open My_deduce.Witness
open My_deduce.Rules
open Smtml

type step_status =
  | Verified
  | Failed of string
  | Unknown

type step = {
  id : int;
  rule : string;
  conclusion : string;
  expr_str : string;
  constraints_str : string list;
  value : float option;
  status : step_status;
}

type result = {
  value : float option;
  expr : Smt_backend.real_expr option;
  status : step_status;
  steps : step list;
}

type packed_proof = Packed : 'p My_deduce.Rules.proof -> packed_proof

type node_val =
  | Scalar of Smt_backend.real_expr
  | Quota of {
      count : Smt_backend.real_expr;
      remainder : Smt_backend.real_expr;
      size : Smt_backend.real_expr;
    }
  | Ratios of Smt_backend.real_expr list
  | WitnessOnly

type raw_step = {
  r_id : int;
  r_rule : string;
  r_conclusion : string;
  r_scalar : Smt_backend.real_expr option;
  r_constraints : Smt_backend.bool_expr list;
  r_side_conditions : Smt_backend.bool_expr list;
}

type builder_state = {
  mutable next_id : int;
  mutable raw_steps : raw_step list;
  mutable all_constraints : Smt_backend.bool_expr list;
}

let fresh_id st =
  let id = st.next_id in
  st.next_id <- id + 1;
  id

let fresh_var st prefix =
  let id = fresh_id st in
  (id, Smt_backend.real_const (Printf.sprintf "%s_%d" prefix id))

let record_step st ~id ~rule ~conclusion ~scalar ~constraints ~side_conditions =
  let all_c = constraints @ side_conditions in
  st.all_constraints <- st.all_constraints @ all_c;
  st.raw_steps <-
    st.raw_steps
    @ [
        {
          r_id = id;
          r_rule = rule;
          r_conclusion = conclusion;
          r_scalar = scalar;
          r_constraints = constraints;
          r_side_conditions = side_conditions;
        };
      ]

let expect_scalar rule = function
  | Scalar e -> e
  | _ -> failwith (Printf.sprintf "My_eval.Eval: expected scalar value in %s" rule)

let conclusion_str (type p) (p : p proof) =
  match My_deduce.Analyzer.conclusion_of_opt p with
  | Some (AnyProp info) -> format_prop info
  | None -> "<PureAxiom>"

let rec gcd_z a b = if Z.equal b Z.zero then Z.abs a else gcd_z b (Z.erem a b)

let lcm_z a b =
  if Z.equal a Z.zero || Z.equal b Z.zero then Z.zero
  else Z.div (Z.abs (Z.mul a b)) (gcd_z a b)

let try_concrete_float (st : builder_state) (e : Smt_backend.real_expr) :
    float option =
  let s = Smt_backend.create_solver () in
  Smt_backend.add_constraints s st.all_constraints;
  match Smt_backend.check s [] with
  | `Sat -> Smt_backend.eval_real s e
  | `Unsat | `Unknown -> None

let try_concrete_ints (st : builder_state) (exprs : Smt_backend.real_expr list) :
    Z.t list option =
  let s = Smt_backend.create_solver () in
  Smt_backend.add_constraints s st.all_constraints;
  match Smt_backend.check s [] with
  | `Sat ->
      let rec collect acc = function
        | [] -> Some (List.rev acc)
        | e :: rest -> (
            match Smt_backend.eval_real s e with
            | Some f ->
                let r = Float.round f in
                if Float.abs (f -. r) < 1e-9 then
                  collect (Z.of_float r :: acc) rest
                else None
            | None -> None)
      in
      collect [] exprs
  | `Unsat | `Unknown -> None

let round_constraints ~(st : builder_state) ~(mode : Env.round_mode)
    ~(input : Smt_backend.real_expr) ~(output : Smt_backend.real_expr)
    ~(id : int) :
    Smt_backend.bool_expr list * Smt_backend.bool_expr list =
  let open Typed in
  let k = Smt_backend.int_const (Printf.sprintf "round_k_%d" id) in
  let kr = Int.to_real k in
  let r1 = Smt_backend.real_v 1.0 in
  let r05 = Smt_backend.real_v 0.5 in
  let concrete_k =
    match try_concrete_float st input with
    | Some f ->
        let kv =
          match mode with
          | Env.Floor -> int_of_float (Float.floor f)
          | Env.Ceil -> int_of_float (Float.ceil f)
          | Env.Nearest -> int_of_float (Float.round f)
          | Env.Multiple_ceil m -> int_of_float (Float.ceil (f /. m))
          | Env.Multiple_floor m -> int_of_float (Float.floor (f /. m))
        in
        [ Int.eq k (Smt_backend.int_v kv); Real.eq kr (Smt_backend.real_v (float_of_int kv)) ]
    | None -> []
  in
  match mode with
  | Env.Floor ->
      let eq = Real.eq output kr in
      let lo = Real.le kr input in
      let hi = Real.lt input (Real.add kr r1) in
      (eq :: concrete_k, [ lo; hi ])
  | Env.Ceil ->
      let eq = Real.eq output kr in
      let lo = Real.le input kr in
      let hi = Real.lt (Real.sub kr r1) input in
      (eq :: concrete_k, [ lo; hi ])
  | Env.Nearest ->
      let eq = Real.eq output kr in
      let lo = Real.le (Real.sub input r05) kr in
      let hi = Real.le kr (Real.add input r05) in
      (eq :: concrete_k, [ lo; hi ])
  | Env.Multiple_ceil m ->
      let mr = Smt_backend.real_v m in
      let eq = Real.eq output (Real.mul kr mr) in
      let lo = Real.le input output in
      let hi = Real.lt (Real.sub output mr) input in
      let pos = Real.lt (Smt_backend.real_v 0.0) mr in
      (eq :: concrete_k, [ lo; hi; pos ])
  | Env.Multiple_floor m ->
      let mr = Smt_backend.real_v m in
      let eq = Real.eq output (Real.mul kr mr) in
      let lo = Real.le output input in
      let hi = Real.lt input (Real.add output mr) in
      let pos = Real.lt (Smt_backend.real_v 0.0) mr in
      (eq :: concrete_k, [ lo; hi; pos ])

let rec eval_node :
    type p.
    strict:bool -> Env.t -> builder_state -> p proof -> node_val =
 fun ~strict env st p ->
  let open Typed in
  let concl = conclusion_str p in
  let zero = Smt_backend.real_v 0.0 in
  let one = Smt_backend.real_v 1.0 in
  let nonzero e = Bool.not (Real.eq e zero) in
  match p with
  | Axiom info -> (
      let key = format_prop info in
      match info with
      | PRatios _ -> (
          match Env.find_ratios key env with
          | Some ws ->
              let id = fresh_id st in
              record_step st ~id ~rule:"Axiom(PRatios)" ~conclusion:concl
                ~scalar:None ~constraints:[] ~side_conditions:[];
              Ratios ws
          | None ->
              failwith
                (Printf.sprintf "My_eval.Eval: missing ratios binding for %s"
                   key))
      | PAgentEq _ | PEntityEq _ | PComplement _ | PProportion _ | PSum _
      | PProduct _ | PGcd _ | PLcd _ | PRoundSpec _ | PExprFormula _
      | PSequenceRule _ | PCompAngle _ | PUnitConv _ | PCompDiff _ ->
          let id = fresh_id st in
          record_step st ~id ~rule:"Axiom(Witness)" ~conclusion:concl
            ~scalar:None ~constraints:[] ~side_conditions:[];
          WitnessOnly
      | PContainer _ | PComp _ | PCompRatio _ | PRatio _ | PRate _
      | PScaleFactor _ | PSlideOffset _ -> (
          let id, v = fresh_var st "ax" in
          match Env.find_expr key env with
          | Some e ->
              let c = Real.eq v e in
              record_step st ~id ~rule:"Axiom" ~conclusion:concl
                ~scalar:(Some v) ~constraints:[ c ] ~side_conditions:[];
              Scalar v
          | None ->
              if strict then
                failwith
                  (Printf.sprintf "My_eval.Eval: unbound axiom %s" key)
              else (
                record_step st ~id ~rule:"Axiom(Symbolic)" ~conclusion:concl
                  ~scalar:(Some v) ~constraints:[] ~side_conditions:[];
                Scalar v))
      | PQuota _ ->
          failwith "My_eval.Eval: direct Axiom PQuota not supported; use DeriveQuota")
  | PureAxiom ->
      if strict then
        failwith "My_eval.Eval: cannot evaluate PureAxiom in strict mode"
      else
        let id, v = fresh_var st "pure" in
        record_step st ~id ~rule:"PureAxiom(Symbolic)" ~conclusion:concl
          ~scalar:(Some v) ~constraints:[] ~side_conditions:[];
        Scalar v
  | EqualAgent (base, eq) ->
      let vb = expect_scalar "EqualAgent" (eval_node ~strict env st base) in
      let _ = eval_node ~strict env st eq in
      let id, v = fresh_var st "eq_agent" in
      let c = Real.eq v vb in
      record_step st ~id ~rule:"EqualAgent" ~conclusion:concl ~scalar:(Some v)
        ~constraints:[ c ] ~side_conditions:[];
      Scalar v
  | SymAgentEq eq ->
      let _ = eval_node ~strict env st eq in
      let id = fresh_id st in
      record_step st ~id ~rule:"SymAgentEq" ~conclusion:concl ~scalar:None
        ~constraints:[] ~side_conditions:[];
      WitnessOnly
  | EqualEntity (base, eq) ->
      let vb = expect_scalar "EqualEntity" (eval_node ~strict env st base) in
      let _ = eval_node ~strict env st eq in
      let id, v = fresh_var st "eq_entity" in
      let c = Real.eq v vb in
      record_step st ~id ~rule:"EqualEntity" ~conclusion:concl ~scalar:(Some v)
        ~constraints:[ c ] ~side_conditions:[];
      Scalar v
  | DeriveComp (a, b) ->
      let va = expect_scalar "DeriveComp" (eval_node ~strict env st a) in
      let vb = expect_scalar "DeriveComp" (eval_node ~strict env st b) in
      let id, v = fresh_var st "dcomp" in
      let c = Real.eq v (Real.sub va vb) in
      record_step st ~id ~rule:"DeriveComp" ~conclusion:concl ~scalar:(Some v)
        ~constraints:[ c ] ~side_conditions:[];
      Scalar v
  | ApplyComp (b, comp) ->
      let vb = expect_scalar "ApplyComp" (eval_node ~strict env st b) in
      let vc = expect_scalar "ApplyComp" (eval_node ~strict env st comp) in
      let id, v = fresh_var st "acomp" in
      let c = Real.eq v (Real.add vb vc) in
      record_step st ~id ~rule:"ApplyComp" ~conclusion:concl ~scalar:(Some v)
        ~constraints:[ c ] ~side_conditions:[];
      Scalar v
  | ApplyCompInvert (a, comp) ->
      let va = expect_scalar "ApplyCompInvert" (eval_node ~strict env st a) in
      let vc =
        expect_scalar "ApplyCompInvert" (eval_node ~strict env st comp)
      in
      let id, v = fresh_var st "acompi" in
      let c = Real.eq v (Real.sub va vc) in
      record_step st ~id ~rule:"ApplyCompInvert" ~conclusion:concl
        ~scalar:(Some v) ~constraints:[ c ] ~side_conditions:[];
      Scalar v
  | DeriveCompRatio (a, b) ->
      let va = expect_scalar "DeriveCompRatio" (eval_node ~strict env st a) in
      let vb = expect_scalar "DeriveCompRatio" (eval_node ~strict env st b) in
      let id, v = fresh_var st "dcratio" in
      let c = Real.eq (Real.mul v vb) va in
      let sc = nonzero vb in
      record_step st ~id ~rule:"DeriveCompRatio" ~conclusion:concl
        ~scalar:(Some v) ~constraints:[ c ] ~side_conditions:[ sc ];
      Scalar v
  | ApplyCompRatio (b, r) ->
      let vb = expect_scalar "ApplyCompRatio" (eval_node ~strict env st b) in
      let vr = expect_scalar "ApplyCompRatio" (eval_node ~strict env st r) in
      let id, v = fresh_var st "acratio" in
      let c = Real.eq v (Real.mul vb vr) in
      record_step st ~id ~rule:"ApplyCompRatio" ~conclusion:concl
        ~scalar:(Some v) ~constraints:[ c ] ~side_conditions:[];
      Scalar v
  | ApplyCompRatioInvert (a, r) ->
      let va =
        expect_scalar "ApplyCompRatioInvert" (eval_node ~strict env st a)
      in
      let vr =
        expect_scalar "ApplyCompRatioInvert" (eval_node ~strict env st r)
      in
      let id, v = fresh_var st "acratioi" in
      let c = Real.eq (Real.mul v vr) va in
      let sc = nonzero vr in
      record_step st ~id ~rule:"ApplyCompRatioInvert" ~conclusion:concl
        ~scalar:(Some v) ~constraints:[ c ] ~side_conditions:[ sc ];
      Scalar v
  | PartFromCompAndRatio (comp_p, ratio_p) ->
      let vc =
        expect_scalar "PartFromCompAndRatio" (eval_node ~strict env st comp_p)
      in
      let vr =
        expect_scalar "PartFromCompAndRatio" (eval_node ~strict env st ratio_p)
      in
      let id, v = fresh_var st "part_cr" in
      let r_minus_1 = Real.sub vr one in
      let c = Real.eq (Real.mul v r_minus_1) vc in
      let sc = nonzero r_minus_1 in
      record_step st ~id ~rule:"PartFromCompAndRatio" ~conclusion:concl
        ~scalar:(Some v) ~constraints:[ c ] ~side_conditions:[ sc ];
      Scalar v
  | DeriveCompDiff (m, s, d) ->
      let vm = expect_scalar "DeriveCompDiff" (eval_node ~strict env st m) in
      let vs = expect_scalar "DeriveCompDiff" (eval_node ~strict env st s) in
      let _ = eval_node ~strict env st d in
      let id, v = fresh_var st "cdiff" in
      let c = Real.eq v (Real.sub vm vs) in
      record_step st ~id ~rule:"DeriveCompDiff" ~conclusion:concl
        ~scalar:(Some v) ~constraints:[ c ] ~side_conditions:[];
      Scalar v
  | RecoverMinuend (s, d, spec) ->
      let vs = expect_scalar "RecoverMinuend" (eval_node ~strict env st s) in
      let vd = expect_scalar "RecoverMinuend" (eval_node ~strict env st d) in
      let _ = eval_node ~strict env st spec in
      let id, v = fresh_var st "minuend" in
      let c = Real.eq v (Real.add vs vd) in
      record_step st ~id ~rule:"RecoverMinuend" ~conclusion:concl
        ~scalar:(Some v) ~constraints:[ c ] ~side_conditions:[];
      Scalar v
  | RecoverSubtrahend (m, d, spec) ->
      let vm =
        expect_scalar "RecoverSubtrahend" (eval_node ~strict env st m)
      in
      let vd =
        expect_scalar "RecoverSubtrahend" (eval_node ~strict env st d)
      in
      let _ = eval_node ~strict env st spec in
      let id, v = fresh_var st "subtrahend" in
      let c = Real.eq v (Real.sub vm vd) in
      record_step st ~id ~rule:"RecoverSubtrahend" ~conclusion:concl
        ~scalar:(Some v) ~constraints:[ c ] ~side_conditions:[];
      Scalar v
  | DeriveAngle (a, rel) ->
      let va = expect_scalar "DeriveAngle" (eval_node ~strict env st a) in
      let _ = eval_node ~strict env st rel in
      let key = conclusion_str rel in
      let rel_name =
        match My_deduce.Analyzer.conclusion_of_opt rel with
        | Some (AnyProp (PCompAngle r)) -> r.rel
        | _ -> ""
      in
      let tf =
        match Env.find_angle_rel ~key ~rel:rel_name env with
        | Some t -> t
        | None ->
            failwith
              (Printf.sprintf "My_eval.Eval: unknown angle relation %s (%s)"
                 rel_name key)
      in
      let id, v = fresh_var st "angle" in
      let c = Real.eq v (tf.forward va) in
      record_step st ~id ~rule:"DeriveAngle" ~conclusion:concl ~scalar:(Some v)
        ~constraints:[ c ] ~side_conditions:[];
      Scalar v
  | DeriveAngleInvert (b, rel) ->
      let vb = expect_scalar "DeriveAngleInvert" (eval_node ~strict env st b) in
      let _ = eval_node ~strict env st rel in
      let key = conclusion_str rel in
      let rel_name =
        match My_deduce.Analyzer.conclusion_of_opt rel with
        | Some (AnyProp (PCompAngle r)) -> r.rel
        | _ -> ""
      in
      let tf =
        match Env.find_angle_rel ~key ~rel:rel_name env with
        | Some t -> t
        | None ->
            failwith
              (Printf.sprintf "My_eval.Eval: unknown angle relation %s (%s)"
                 rel_name key)
      in
      let id, v = fresh_var st "angle_inv" in
      let c = Real.eq v (tf.backward vb) in
      record_step st ~id ~rule:"DeriveAngleInvert" ~conclusion:concl
        ~scalar:(Some v) ~constraints:[ c ] ~side_conditions:[];
      Scalar v
  | PartFromWhole (w, r) ->
      let vw = expect_scalar "PartFromWhole" (eval_node ~strict env st w) in
      let vr = expect_scalar "PartFromWhole" (eval_node ~strict env st r) in
      let id, v = fresh_var st "part" in
      let c = Real.eq v (Real.mul vw vr) in
      record_step st ~id ~rule:"PartFromWhole" ~conclusion:concl
        ~scalar:(Some v) ~constraints:[ c ] ~side_conditions:[];
      Scalar v
  | WholeFromPart (p_proof, r) ->
      let vp =
        expect_scalar "WholeFromPart" (eval_node ~strict env st p_proof)
      in
      let vr = expect_scalar "WholeFromPart" (eval_node ~strict env st r) in
      let id, v = fresh_var st "whole" in
      let c = Real.eq (Real.mul v vr) vp in
      let sc = nonzero vr in
      record_step st ~id ~rule:"WholeFromPart" ~conclusion:concl
        ~scalar:(Some v) ~constraints:[ c ] ~side_conditions:[ sc ];
      Scalar v
  | DeriveRatio (w, p_proof) ->
      let vw = expect_scalar "DeriveRatio" (eval_node ~strict env st w) in
      let vp =
        expect_scalar "DeriveRatio" (eval_node ~strict env st p_proof)
      in
      let id, v = fresh_var st "ratio" in
      let c = Real.eq (Real.mul v vw) vp in
      let sc = nonzero vw in
      record_step st ~id ~rule:"DeriveRatio" ~conclusion:concl ~scalar:(Some v)
        ~constraints:[ c ] ~side_conditions:[ sc ];
      Scalar v
  | DeriveComplement (r, comp) ->
      let vr = expect_scalar "DeriveComplement" (eval_node ~strict env st r) in
      let _ = eval_node ~strict env st comp in
      let id, v = fresh_var st "comp_ratio" in
      let c = Real.eq v (Real.sub one vr) in
      record_step st ~id ~rule:"DeriveComplement" ~conclusion:concl
        ~scalar:(Some v) ~constraints:[ c ] ~side_conditions:[];
      Scalar v
  | RatioToCompRatio r ->
      let vr = expect_scalar "RatioToCompRatio" (eval_node ~strict env st r) in
      let id, v = fresh_var st "r2cr" in
      let c = Real.eq (Real.mul v vr) one in
      let sc = nonzero vr in
      record_step st ~id ~rule:"RatioToCompRatio" ~conclusion:concl
        ~scalar:(Some v) ~constraints:[ c ] ~side_conditions:[ sc ];
      Scalar v
  | FromRatios { ratios; known; known_role; target_role } ->
      let weights =
        match eval_node ~strict env st ratios with
        | Ratios ws -> ws
        | _ -> failwith "My_eval.Eval: expected Ratios in FromRatios"
      in
      let vk = expect_scalar "FromRatios" (eval_node ~strict env st known) in
      let rec index_of_member :
          type x xs. (x, xs) My_deduce.Predicates.member -> int = function
        | My_deduce.Predicates.Here -> 0
        | My_deduce.Predicates.Next rest -> 1 + index_of_member rest
      in
      let weight_of_role :
          type x w parts.
          (x, w, parts) My_deduce.Predicates.ratio_role -> Smt_backend.real_expr =
       fun role ->
        match role with
        | My_deduce.Predicates.Whole -> List.fold_left Real.add zero weights
        | My_deduce.Predicates.Part m -> (
            let idx = index_of_member m in
            match List.nth_opt weights idx with
            | Some w -> w
            | None ->
                failwith
                  (Printf.sprintf
                     "My_eval.Eval: ratio index %d out of bounds (len=%d)" idx
                     (List.length weights)))
      in
      let wk = weight_of_role known_role in
      let wt = weight_of_role target_role in
      let id, v = fresh_var st "from_ratios" in
      let c = Real.eq (Real.mul v wk) (Real.mul vk wt) in
      let sc = nonzero wk in
      record_step st ~id ~rule:"FromRatios" ~conclusion:concl ~scalar:(Some v)
        ~constraints:[ c ] ~side_conditions:[ sc ];
      Scalar v
  | Scale (a, f) ->
      let va = expect_scalar "Scale" (eval_node ~strict env st a) in
      let vf = expect_scalar "Scale" (eval_node ~strict env st f) in
      let id, v = fresh_var st "scale" in
      let c = Real.eq v (Real.mul va vf) in
      record_step st ~id ~rule:"Scale" ~conclusion:concl ~scalar:(Some v)
        ~constraints:[ c ] ~side_conditions:[];
      Scalar v
  | ScaleInvert (a, f) ->
      let va = expect_scalar "ScaleInvert" (eval_node ~strict env st a) in
      let vf = expect_scalar "ScaleInvert" (eval_node ~strict env st f) in
      let id, v = fresh_var st "scale_inv" in
      let c = Real.eq (Real.mul v vf) va in
      let sc = nonzero vf in
      record_step st ~id ~rule:"ScaleInvert" ~conclusion:concl
        ~scalar:(Some v) ~constraints:[ c ] ~side_conditions:[ sc ];
      Scalar v
  | Slide (a, o) ->
      let va = expect_scalar "Slide" (eval_node ~strict env st a) in
      let vo = expect_scalar "Slide" (eval_node ~strict env st o) in
      let id, v = fresh_var st "slide" in
      let c = Real.eq v (Real.add va vo) in
      record_step st ~id ~rule:"Slide" ~conclusion:concl ~scalar:(Some v)
        ~constraints:[ c ] ~side_conditions:[];
      Scalar v
  | SlideInvert (a, o) ->
      let va = expect_scalar "SlideInvert" (eval_node ~strict env st a) in
      let vo = expect_scalar "SlideInvert" (eval_node ~strict env st o) in
      let id, v = fresh_var st "slide_inv" in
      let c = Real.eq v (Real.sub va vo) in
      record_step st ~id ~rule:"SlideInvert" ~conclusion:concl
        ~scalar:(Some v) ~constraints:[ c ] ~side_conditions:[];
      Scalar v
  | DeriveRate (e, b) ->
      let ve = expect_scalar "DeriveRate" (eval_node ~strict env st e) in
      let vb = expect_scalar "DeriveRate" (eval_node ~strict env st b) in
      let id, v = fresh_var st "rate" in
      let c = Real.eq (Real.mul v vb) ve in
      let sc = nonzero vb in
      record_step st ~id ~rule:"DeriveRate" ~conclusion:concl ~scalar:(Some v)
        ~constraints:[ c ] ~side_conditions:[ sc ];
      Scalar v
  | ApplyRate (b, r) ->
      let vb = expect_scalar "ApplyRate" (eval_node ~strict env st b) in
      let vr = expect_scalar "ApplyRate" (eval_node ~strict env st r) in
      let id, v = fresh_var st "apply_rate" in
      let c = Real.eq v (Real.mul vb vr) in
      record_step st ~id ~rule:"ApplyRate" ~conclusion:concl ~scalar:(Some v)
        ~constraints:[ c ] ~side_conditions:[];
      Scalar v
  | ApplyRateInvert (e, r) ->
      let ve = expect_scalar "ApplyRateInvert" (eval_node ~strict env st e) in
      let vr = expect_scalar "ApplyRateInvert" (eval_node ~strict env st r) in
      let id, v = fresh_var st "apply_rate_inv" in
      let c = Real.eq (Real.mul v vr) ve in
      let sc = nonzero vr in
      record_step st ~id ~rule:"ApplyRateInvert" ~conclusion:concl
        ~scalar:(Some v) ~constraints:[ c ] ~side_conditions:[ sc ];
      Scalar v
  | DeriveQuota (total, group_size) ->
      let vt = expect_scalar "DeriveQuota" (eval_node ~strict env st total) in
      let vs =
        expect_scalar "DeriveQuota" (eval_node ~strict env st group_size)
      in
      let id = fresh_id st in
      let q_int = Smt_backend.int_const (Printf.sprintf "quota_q_%d" id) in
      let q_real = Int.to_real q_int in
      let rem = Smt_backend.real_const (Printf.sprintf "quota_rem_%d" id) in
      let concrete_q =
        match (try_concrete_float st vt, try_concrete_float st vs) with
        | Some ft, Some fs when fs > 0.0 ->
            let qv = int_of_float (Float.floor (ft /. fs)) in
            [
              Int.eq q_int (Smt_backend.int_v qv);
              Real.eq q_real (Smt_backend.real_v (float_of_int qv));
            ]
        | _ -> []
      in
      let eq_div = Real.eq vt (Real.add (Real.mul q_real vs) rem) in
      let sc_pos_s = Real.lt zero vs in
      let sc_nonneg_q = Int.le (Smt_backend.int_v 0) q_int in
      let sc_rem_lo = Real.le zero rem in
      let sc_rem_hi = Real.lt rem vs in
      record_step st ~id ~rule:"DeriveQuota" ~conclusion:concl ~scalar:None
        ~constraints:(eq_div :: sc_nonneg_q :: sc_rem_lo :: sc_rem_hi :: concrete_q)
        ~side_conditions:[ sc_pos_s ];
      Quota { count = q_real; remainder = rem; size = vs }
  | QuotaGroupCount q -> (
      match eval_node ~strict env st q with
      | Quota { count; _ } ->
          let id, v = fresh_var st "q_count" in
          let c = Real.eq v count in
          record_step st ~id ~rule:"QuotaGroupCount" ~conclusion:concl
            ~scalar:(Some v) ~constraints:[ c ] ~side_conditions:[];
          Scalar v
      | _ -> failwith "My_eval.Eval: expected Quota in QuotaGroupCount")
  | QuotaRemainder q -> (
      match eval_node ~strict env st q with
      | Quota { remainder; _ } ->
          let id, v = fresh_var st "q_rem" in
          let c = Real.eq v remainder in
          record_step st ~id ~rule:"QuotaRemainder" ~conclusion:concl
            ~scalar:(Some v) ~constraints:[ c ] ~side_conditions:[];
          Scalar v
      | _ -> failwith "My_eval.Eval: expected Quota in QuotaRemainder")
  | QuotaSize q -> (
      match eval_node ~strict env st q with
      | Quota { size; _ } ->
          let id, v = fresh_var st "q_size" in
          let c = Real.eq v size in
          record_step st ~id ~rule:"QuotaSize" ~conclusion:concl
            ~scalar:(Some v) ~constraints:[ c ] ~side_conditions:[];
          Scalar v
      | _ -> failwith "My_eval.Eval: expected Quota in QuotaSize")
  | ApplySum (parts, spec) ->
      let vals = eval_clist ~strict env st parts in
      let _ = eval_node ~strict env st spec in
      let id, v = fresh_var st "sum" in
      let sum_expr = List.fold_left Real.add zero vals in
      let c = Real.eq v sum_expr in
      record_step st ~id ~rule:"ApplySum" ~conclusion:concl ~scalar:(Some v)
        ~constraints:[ c ] ~side_conditions:[];
      Scalar v
  | ApplyProduct (factors, spec) ->
      let vals = eval_einputs ~strict env st factors in
      let _ = eval_node ~strict env st spec in
      let id, v = fresh_var st "prod" in
      let prod_expr = List.fold_left Real.mul one vals in
      let c = Real.eq v prod_expr in
      record_step st ~id ~rule:"ApplyProduct" ~conclusion:concl
        ~scalar:(Some v) ~constraints:[ c ] ~side_conditions:[];
      Scalar v
  | ConvertUnit (c_proof, u_proof) ->
      let vc =
        expect_scalar "ConvertUnit" (eval_node ~strict env st c_proof)
      in
      let _ = eval_node ~strict env st u_proof in
      let key = conclusion_str u_proof in
      let from_unit, to_unit =
        match My_deduce.Analyzer.conclusion_of_opt u_proof with
        | Some (AnyProp (PUnitConv u)) -> (u.from_unit, u.to_unit)
        | _ -> ("", "")
      in
      let factor =
        match Env.find_unit_conv ~key ~from_unit ~to_unit env with
        | Some f -> f
        | None ->
            failwith
              (Printf.sprintf
                 "My_eval.Eval: missing unit conversion factor for %s -> %s (%s)"
                 from_unit to_unit key)
      in
      let fr = Smt_backend.real_v factor in
      let id, v = fresh_var st "uconv" in
      let c = Real.eq v (Real.mul vc fr) in
      let sc = Real.lt zero fr in
      record_step st ~id ~rule:"ConvertUnit" ~conclusion:concl
        ~scalar:(Some v) ~constraints:[ c ] ~side_conditions:[ sc ];
      Scalar v
  | Round (c_proof, spec) ->
      let vc = expect_scalar "Round" (eval_node ~strict env st c_proof) in
      let _ = eval_node ~strict env st spec in
      let mode = Env.find_round (conclusion_str spec) env in
      let id, v = fresh_var st "round" in
      let cs, scs = round_constraints ~st ~mode ~input:vc ~output:v ~id in
      record_step st ~id ~rule:"Round" ~conclusion:concl ~scalar:(Some v)
        ~constraints:cs ~side_conditions:scs;
      Scalar v
  | ComputeGcd (parts, spec) ->
      let vals = eval_clist ~strict env st parts in
      let _ = eval_node ~strict env st spec in
      let id, v = fresh_var st "gcd" in
      let ig = Smt_backend.int_const (Printf.sprintf "gcd_i_%d" id) in
      let i0 = Smt_backend.int_v 0 in
      let int_pairs =
        List.mapi
          (fun idx e ->
            let iv = Smt_backend.int_const (Printf.sprintf "gcd_in_%d_%d" id idx) in
            (e, iv))
          vals
      in
      let int_eqs =
        List.map (fun (e, iv) -> Real.eq e (Int.to_real iv)) int_pairs
      in
      let pos_inputs = List.map (fun (_, iv) -> Int.lt i0 iv) int_pairs in
      let div_conds =
        List.map
          (fun (_, iv) -> Int.eq (Int.mod_ iv ig) i0)
          int_pairs
      in
      let concrete_eq =
        match try_concrete_ints st vals with
        | Some xs when xs <> [] ->
            let g = List.fold_left gcd_z (List.hd xs) (List.tl xs) in
            let input_eqs =
              List.map2 (fun (_, iv) z -> Int.eq iv (Int.v z)) int_pairs xs
            in
            [
              Int.eq ig (Int.v g);
              Real.eq v (Smt_backend.real_v (Z.to_float g));
            ]
            @ input_eqs
        | _ -> []
      in
      let cs = [ Real.eq v (Int.to_real ig) ] @ int_eqs @ concrete_eq in
      let scs = [ Int.lt i0 ig ] @ pos_inputs @ div_conds in
      record_step st ~id ~rule:"ComputeGcd" ~conclusion:concl ~scalar:(Some v)
        ~constraints:cs ~side_conditions:scs;
      Scalar v
  | ComputeLcd (parts, spec) ->
      let vals = eval_clist ~strict env st parts in
      let _ = eval_node ~strict env st spec in
      let id, v = fresh_var st "lcd" in
      let il = Smt_backend.int_const (Printf.sprintf "lcd_i_%d" id) in
      let i0 = Smt_backend.int_v 0 in
      let int_pairs =
        List.mapi
          (fun idx e ->
            let iv = Smt_backend.int_const (Printf.sprintf "lcd_in_%d_%d" id idx) in
            (e, iv))
          vals
      in
      let int_eqs =
        List.map (fun (e, iv) -> Real.eq e (Int.to_real iv)) int_pairs
      in
      let pos_inputs = List.map (fun (_, iv) -> Int.lt i0 iv) int_pairs in
      let div_conds =
        List.map
          (fun (_, iv) -> Int.eq (Int.mod_ il iv) i0)
          int_pairs
      in
      let concrete_eq =
        match try_concrete_ints st vals with
        | Some xs when xs <> [] ->
            let l = List.fold_left lcm_z (List.hd xs) (List.tl xs) in
            let input_eqs =
              List.map2 (fun (_, iv) z -> Int.eq iv (Int.v z)) int_pairs xs
            in
            [
              Int.eq il (Int.v l);
              Real.eq v (Smt_backend.real_v (Z.to_float l));
            ]
            @ input_eqs
        | _ -> []
      in
      let cs = [ Real.eq v (Int.to_real il) ] @ int_eqs @ concrete_eq in
      let scs = [ Int.lt i0 il ] @ pos_inputs @ div_conds in
      record_step st ~id ~rule:"ComputeLcd" ~conclusion:concl ~scalar:(Some v)
        ~constraints:cs ~side_conditions:scs;
      Scalar v
  | DirectProportion (r, prop) ->
      let vr =
        expect_scalar "DirectProportion" (eval_node ~strict env st r)
      in
      let _ = eval_node ~strict env st prop in
      let id, v = fresh_var st "dprop" in
      let c = Real.eq v vr in
      record_step st ~id ~rule:"DirectProportion" ~conclusion:concl
        ~scalar:(Some v) ~constraints:[ c ] ~side_conditions:[];
      Scalar v
  | InverseProportion (r, prop) ->
      let vr =
        expect_scalar "InverseProportion" (eval_node ~strict env st r)
      in
      let _ = eval_node ~strict env st prop in
      let id, v = fresh_var st "iprop" in
      let c = Real.eq (Real.mul v vr) one in
      let sc = nonzero vr in
      record_step st ~id ~rule:"InverseProportion" ~conclusion:concl
        ~scalar:(Some v) ~constraints:[ c ] ~side_conditions:[ sc ];
      Scalar v
  | EvalExpr (ins, formula) ->
      let args = eval_einputs ~strict env st ins in
      let _ = eval_node ~strict env st formula in
      let key = conclusion_str formula in
      let id, v = fresh_var st "expr" in
      let c =
        match Env.find_formula key env with
        | Some fn -> Real.eq v (fn args)
        | None -> (
            match My_deduce.Analyzer.conclusion_of_opt formula with
            | Some (AnyProp (PExprFormula { formula = fn_name; _ })) ->
                let open My_deduce.Predicates in
                let r2 = Smt_backend.real_v 2.0 in
                let r4 = Smt_backend.real_v 4.0 in
                let r6 = Smt_backend.real_v 6.0 in
                let pi = Smt_backend.real_v Float.pi in
                let eq_expr e = Real.eq v e in
                begin match (fn_name, args) with
                | Square_o, [ a ] -> eq_expr (Real.mul r4 a)
                | Square_a, [ o ] -> eq_expr (Real.div o r4)
                | Rectangle_o, [ a; b ] -> eq_expr (Real.mul r2 (Real.add a b))
                | Rectangle_a, [ o; b ] | Rectangle_b, [ o; b ] ->
                    eq_expr (Real.sub (Real.div o r2) b)
                | Circle_o, [ r ] -> eq_expr (Real.mul (Real.mul r2 pi) r)
                | Circle_r, [ o ] -> eq_expr (Real.div o (Real.mul r2 pi))
                | Circle_d, [ o ] -> eq_expr (Real.div o pi)
                | Triangle_o, [ a; b; c ] -> eq_expr (Real.add (Real.add a b) c)
                | Triangle_a, [ o; b; c ]
                | Triangle_b, [ o; b; c ]
                | Triangle_c, [ o; b; c ] ->
                    eq_expr (Real.sub o (Real.add b c))
                | Circle_S, [ r ] -> eq_expr (Real.mul pi (Real.mul r r))
                | Square_S, [ a ] | Square, [ a ] -> eq_expr (Real.mul a a)
                | Rectangle_S, [ a; b ] | BaseArea_V, [ a; b ] | Speed_s, [ a; b ]
                  ->
                    eq_expr (Real.mul a b)
                | Rectangle_a_from_S, [ s; b ]
                | Rectangle_b_from_S, [ s; b ]
                | BaseArea_h_from_V, [ s; b ]
                | BaseArea_S_from_V, [ s; b ]
                | Speed_v, [ s; b ]
                | Speed_t, [ s; b ] ->
                    eq_expr (Real.div s b)
                | Triangle_S, [ b; h ] ->
                    eq_expr (Real.div (Real.mul b h) r2)
                | Triangle_b_from_S, [ s; h ] | Triangle_h_from_S, [ s; h ] ->
                    eq_expr (Real.div (Real.mul r2 s) h)
                | Cube_S, [ a ] -> eq_expr (Real.mul r6 (Real.mul a a))
                | Cuboid_S, [ a; b; c ] ->
                    let ab = Real.mul a b in
                    let ac = Real.mul a c in
                    let bc = Real.mul b c in
                    eq_expr (Real.mul r2 (Real.add (Real.add ab ac) bc))
                | Cylinder_S, [ r; h ] ->
                    eq_expr (Real.mul (Real.mul (Real.mul r2 pi) r) (Real.add r h))
                | Sphere_S, [ r ] -> eq_expr (Real.mul (Real.mul r4 pi) (Real.mul r r))
                | Cube_V, [ a ] -> eq_expr (Real.mul a (Real.mul a a))
                | Cuboid_V, [ a; b; c ] -> eq_expr (Real.mul (Real.mul a b) c)
                | Cylinder_V, [ r; h ] ->
                    eq_expr (Real.mul (Real.mul pi (Real.mul r r)) h)
                | Sqrt, [ y ] ->
                    Typed.Bool.and_ (Real.eq (Real.mul v v) y) (Real.le zero v)
                | Pythagoras_c, [ a; b ] ->
                    Typed.Bool.and_
                      (Real.eq (Real.mul v v) (Real.add (Real.mul a a) (Real.mul b b)))
                      (Real.le zero v)
                | Pythagoras_a, [ c; b ] ->
                    Typed.Bool.and_
                      (Real.eq (Real.mul v v) (Real.sub (Real.mul c c) (Real.mul b b)))
                      (Real.le zero v)
                | _ ->
                    failwith
                      (Printf.sprintf
                         "My_eval.Eval: unsupported arity or formula %s (bind \
                          manually in Env)"
                         (string_of_formula fn_name))
                end
            | _ ->
                failwith
                  (Printf.sprintf "My_eval.Eval: missing formula binding for %s"
                     key))
      in
      record_step st ~id ~rule:"EvalExpr" ~conclusion:concl ~scalar:(Some v)
        ~constraints:[ c ] ~side_conditions:[];
      Scalar v
  | EvalSequence (pos, seq) ->
      let vp = expect_scalar "EvalSequence" (eval_node ~strict env st pos) in
      let _ = eval_node ~strict env st seq in
      let key = conclusion_str seq in
      let f =
        match Env.find_sequence key env with
        | Some fn -> fn
        | None ->
            failwith
              (Printf.sprintf "My_eval.Eval: missing sequence binding for %s"
                 key)
      in
      let id, v = fresh_var st "seq" in
      let c = Real.eq v (f vp) in
      record_step st ~id ~rule:"EvalSequence" ~conclusion:concl ~scalar:(Some v)
        ~constraints:[ c ] ~side_conditions:[];
      Scalar v

and eval_clist :
    type xs e.
    strict:bool ->
    Env.t ->
    builder_state ->
    (xs, e) container_list ->
    Smt_backend.real_expr list =
 fun ~strict env st -> function
  | CNil -> []
  | CCons (h, t) ->
      let vh = expect_scalar "container_list" (eval_node ~strict env st h) in
      vh :: eval_clist ~strict env st t

and eval_einputs :
    type xs.
    strict:bool ->
    Env.t ->
    builder_state ->
    xs expr_inputs ->
    Smt_backend.real_expr list =
 fun ~strict env st -> function
  | ENil -> []
  | ECons (h, t) ->
      let vh = expect_scalar "expr_inputs" (eval_node ~strict env st h) in
      vh :: eval_einputs ~strict env st t

let finalize_steps ~solver ~all_constraints ~global_status
    (raw_steps : raw_step list) : step list =
  let rec loop acc_prefix = function
    | [] -> []
    | rs :: rest ->
        let all_step_c = rs.r_constraints @ rs.r_side_conditions in
        let prefix' = acc_prefix @ all_step_c in
        let value =
          match (global_status, rs.r_scalar) with
          | `Sat, Some e -> Smt_backend.eval_real solver e
          | _ -> None
        in
        let status =
          match global_status with
          | `Sat ->
              let failed_sc =
                List.find_opt
                  (fun sc ->
                    not (Smt_backend.is_valid_given ~base:all_constraints sc))
                  rs.r_side_conditions
              in
              begin match failed_sc with
              | Some sc ->
                  Failed
                    (Printf.sprintf "side condition not valid: %s"
                       (Smt_backend.bool_to_string sc))
              | None -> Verified
              end
          | `Unknown -> Unknown
          | `Unsat ->
              let s = Smt_backend.create_solver () in
              Smt_backend.add_constraints s prefix';
              begin match Smt_backend.check s [] with
              | `Sat -> Verified
              | `Unsat ->
                  Failed "contradictory constraint at this step"
              | `Unknown -> Unknown
              end
        in
        let step =
          {
            id = rs.r_id;
            rule = rs.r_rule;
            conclusion = rs.r_conclusion;
            expr_str =
              (match rs.r_scalar with
              | Some e -> Smt_backend.expr_to_string e
              | None -> "<witness>");
            constraints_str = List.map Smt_backend.bool_to_string all_step_c;
            value;
            status;
          }
        in
        step :: loop prefix' rest
  in
  loop [] raw_steps

let run_eval ?(strict = false) ?expected_expr env proof =
  let st = { next_id = 0; raw_steps = []; all_constraints = [] } in
  let root_val = eval_node ~strict env st proof in
  let root_scalar =
    match root_val with Scalar e -> Some e | _ -> None
  in
  let solver = Smt_backend.create_solver () in
  Smt_backend.add_constraints solver st.all_constraints;
  let global_status = Smt_backend.check solver [] in
  let steps =
    finalize_steps ~solver ~all_constraints:st.all_constraints ~global_status
      st.raw_steps
  in
  let root_value =
    match (global_status, root_scalar) with
    | `Sat, Some e -> Smt_backend.eval_real solver e
    | _ -> None
  in
  let overall_status =
    match global_status with
    | `Unknown -> Unknown
    | `Unsat -> Failed "deduction constraints are unsatisfiable (UNSAT)"
    | `Sat -> (
        match
          List.find_opt
            (fun (s : step) -> match s.status with Failed _ -> true | _ -> false)
            steps
        with
        | Some s -> s.status
        | None -> (
            match (expected_expr, root_scalar) with
            | Some exp, Some r ->
                let eq = Typed.Real.eq r exp in
                if Smt_backend.is_valid_given ~base:st.all_constraints eq then
                  Verified
                else
                  Failed
                    (Printf.sprintf
                       "expected value %s does not match deduced value %s"
                       (Smt_backend.expr_to_string exp)
                       (match root_value with
                       | Some v -> Printf.sprintf "%g" v
                       | None -> "?"))
            | _ -> Verified))
  in
  { value = root_value; expr = root_scalar; status = overall_status; steps }

let eval ?strict env proof = run_eval ?strict env proof

let eval_packed ?strict env (Packed proof) = run_eval ?strict env proof

let verify ?strict ~expected env proof =
  run_eval ?strict ~expected_expr:(Smt_backend.real_v expected) env proof

let verify_rat ?strict ~num ~den env proof =
  run_eval ?strict ~expected_expr:(Smt_backend.rat_v num den) env proof

let pp_status fmt = function
  | Verified -> Format.fprintf fmt "VERIFIED"
  | Failed msg -> Format.fprintf fmt "FAILED (%s)" msg
  | Unknown -> Format.fprintf fmt "UNKNOWN"

let pp_result fmt res =
  Format.fprintf fmt "Status: %a | Value: %s@." pp_status res.status
    (match res.value with Some v -> Printf.sprintf "%g" v | None -> "N/A");
  List.iter
    (fun s ->
      Format.fprintf fmt "  [%02d] %-20s %-38s = %-10s [%a]@." s.id s.rule
        s.conclusion
        (match s.value with Some v -> Printf.sprintf "%g" v | None -> "-")
        pp_status s.status)
    res.steps

let print_result res = Format.printf "%a" pp_result res
