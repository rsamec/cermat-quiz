open Predicates
open Witness
open Rules

exception Missing_prop_info

let conclusion_of_opt : type p. p proof -> any_prop_info option =
 fun root ->
  let rec go : type q. q proof -> any_prop_info = function
    | Axiom info -> AnyProp info
    | PureAxiom -> raise Missing_prop_info
    | EqualAgent (p, eq) -> (
        match (go p, go eq) with
        | AnyProp (PContainer c), AnyProp (PAgentEq ae) ->
            AnyProp (PContainer { agent = ae.to_agent; entity = c.entity })
        | _ -> raise Missing_prop_info)
    | SymAgentEq eq -> (
        match go eq with
        | AnyProp (PAgentEq ae) ->
            AnyProp
              (PAgentEq
                 {
                   from_agent = ae.to_agent;
                   to_agent = ae.from_agent;
                   entity = ae.entity;
                 })
        | _ -> raise Missing_prop_info)
    | EqualEntity (p, eq) -> (
        match (go p, go eq) with
        | AnyProp (PContainer c), AnyProp (PEntityEq ee) ->
            AnyProp
              (PContainer
                 { agent = c.agent; entity = (ee.to_kind, ee.unit_spec) })
        | _ -> raise Missing_prop_info)
    | DeriveComp (a, b) -> (
        match (go a, go b) with
        | AnyProp (PContainer ca), AnyProp (PContainer cb) ->
            AnyProp
              (PComp { agent_a = ca.agent; agent_b = cb.agent; entity = ca.entity })
        | _ -> raise Missing_prop_info)
    | ApplyComp (base, c) -> (
        match (go base, go c) with
        | AnyProp (PContainer cb), AnyProp (PComp cc) ->
            AnyProp (PContainer { agent = cc.agent_a; entity = cb.entity })
        | _ -> raise Missing_prop_info)
    | ApplyCompInvert (a, c) -> (
        match (go a, go c) with
        | AnyProp (PContainer ca), AnyProp (PComp cc) ->
            AnyProp (PContainer { agent = cc.agent_b; entity = ca.entity })
        | _ -> raise Missing_prop_info)
    | DeriveCompRatio (a, b) -> (
        match (go a, go b) with
        | AnyProp (PContainer ca), AnyProp (PContainer cb) ->
            let kind, _ = ca.entity in
            AnyProp (PCompRatio { agent_a = ca.agent; agent_b = cb.agent; kind })
        | _ -> raise Missing_prop_info)
    | ApplyCompRatio (base, r) -> (
        match (go base, go r) with
        | AnyProp (PContainer cb), AnyProp (PCompRatio cr) ->
            AnyProp (PContainer { agent = cr.agent_a; entity = cb.entity })
        | _ -> raise Missing_prop_info)
    | ApplyCompRatioInvert (a, r) -> (
        match (go a, go r) with
        | AnyProp (PContainer ca), AnyProp (PCompRatio cr) ->
            AnyProp (PContainer { agent = cr.agent_b; entity = ca.entity })
        | _ -> raise Missing_prop_info)
    | PartFromCompAndRatio (c, r) -> (
        match (go c, go r) with
        | AnyProp (PComp cc), AnyProp (PCompRatio _) ->
            AnyProp (PContainer { agent = cc.agent_b; entity = cc.entity })
        | _ -> raise Missing_prop_info)
    | DeriveCompDiff (_, _, d) -> (
        match go d with
        | AnyProp (PCompDiff cd) ->
            AnyProp (PContainer { agent = cd.diff; entity = cd.entity })
        | _ -> raise Missing_prop_info)
    | RecoverMinuend (_, _, d) -> (
        match go d with
        | AnyProp (PCompDiff cd) ->
            AnyProp (PContainer { agent = cd.minuend; entity = cd.entity })
        | _ -> raise Missing_prop_info)
    | RecoverSubtrahend (_, _, d) -> (
        match go d with
        | AnyProp (PCompDiff cd) ->
            AnyProp (PContainer { agent = cd.subtrahend; entity = cd.entity })
        | _ -> raise Missing_prop_info)
    | DeriveAngle (a, rel) -> (
        match (go a, go rel) with
        | AnyProp (PContainer ca), AnyProp (PCompAngle cr) ->
            AnyProp (PContainer { agent = cr.angle_b; entity = ca.entity })
        | _ -> raise Missing_prop_info)
    | DeriveAngleInvert (b, rel) -> (
        match (go b, go rel) with
        | AnyProp (PContainer cb), AnyProp (PCompAngle cr) ->
            AnyProp (PContainer { agent = cr.angle_a; entity = cb.entity })
        | _ -> raise Missing_prop_info)
    | PartFromWhole (w, r) -> (
        match (go w, go r) with
        | AnyProp (PContainer cw), AnyProp (PRatio cr) ->
            AnyProp (PContainer { agent = cr.part; entity = cw.entity })
        | _ -> raise Missing_prop_info)
    | WholeFromPart (p, r) -> (
        match (go p, go r) with
        | AnyProp (PContainer cp), AnyProp (PRatio cr) ->
            AnyProp (PContainer { agent = cr.whole; entity = cp.entity })
        | _ -> raise Missing_prop_info)
    | DeriveRatio (w, p) -> (
        match (go w, go p) with
        | AnyProp (PContainer cw), AnyProp (PContainer cp) ->
            let kind, _ = cw.entity in
            AnyProp (PRatio { whole = cw.agent; part = cp.agent; kind })
        | _ -> raise Missing_prop_info)
    | DeriveComplement (_, comp) -> (
        match go comp with
        | AnyProp (PComplement cc) ->
            AnyProp
              (PRatio { whole = cc.whole; part = cc.comp; kind = cc.kind })
        | _ -> raise Missing_prop_info)
    | RatioToCompRatio r -> (
        match go r with
        | AnyProp (PRatio pr) ->
            AnyProp
              (PCompRatio
                 { agent_a = pr.whole; agent_b = pr.part; kind = pr.kind })
        | _ -> raise Missing_prop_info)
    | FromRatios { ratios; known; target_role; _ } -> (
        match (ratios, go known) with
        | Axiom r_info, AnyProp (PContainer kc) ->
            AnyProp
              (PContainer
                 {
                   agent = name_of_role target_role r_info;
                   entity = kc.entity;
                 })
        | _ -> raise Missing_prop_info)
    | Scale (c, _) -> go c
    | ScaleInvert (c, _) -> go c
    | Slide (c, _) -> go c
    | SlideInvert (c, _) -> go c
    | Round (c, _) -> go c
    | DeriveRate (e, b) -> (
        match (go e, go b) with
        | AnyProp (PContainer ce), AnyProp (PContainer cb) ->
            AnyProp
              (PRate
                 { agent = ce.agent; entity = ce.entity; base_entity = cb.entity })
        | _ -> raise Missing_prop_info)
    | ApplyRate (b, r) -> (
        match (go b, go r) with
        | AnyProp (PContainer cb), AnyProp (PRate cr) ->
            AnyProp (PContainer { agent = cb.agent; entity = cr.entity })
        | _ -> raise Missing_prop_info)
    | ApplyRateInvert (e, r) -> (
        match (go e, go r) with
        | AnyProp (PContainer ce), AnyProp (PRate cr) ->
            AnyProp (PContainer { agent = ce.agent; entity = cr.base_entity })
        | _ -> raise Missing_prop_info)
    | DeriveQuota (item, q) -> (
        match (go item, go q) with
        | AnyProp (PContainer ci), AnyProp (PContainer cq) ->
            AnyProp
              (PQuota
                 {
                   total_agent = ci.agent;
                   group_agent = cq.agent;
                   group_entity = ("skupina", Counted);
                   item_entity = cq.entity;
                 })
        | _ -> raise Missing_prop_info)
    | QuotaGroupCount q -> (
        match go q with
        | AnyProp (PQuota cq) ->
            AnyProp
              (PContainer { agent = cq.group_agent; entity = cq.group_entity })
        | _ -> raise Missing_prop_info)
    | QuotaRemainder q -> (
        match go q with
        | AnyProp (PQuota cq) ->
            let agent =
              if cq.total_agent = cq.group_agent then
                Printf.sprintf "zbytek(%s)" cq.total_agent
              else
                Printf.sprintf "zbytek(%s / %s)" cq.total_agent cq.group_agent
            in
            AnyProp (PContainer { agent; entity = cq.item_entity })
        | _ -> raise Missing_prop_info)
    | QuotaSize q -> (
        match go q with
        | AnyProp (PQuota cq) ->
            AnyProp
              (PContainer { agent = cq.group_agent; entity = cq.item_entity })
        | _ -> raise Missing_prop_info)
    | ApplySum (_, s) -> (
        match go s with
        | AnyProp (PSum cs) ->
            AnyProp (PContainer { agent = cs.whole; entity = cs.entity })
        | _ -> raise Missing_prop_info)
    | ApplyProduct (_, p) -> (
        match go p with
        | AnyProp (PProduct cp) ->
            AnyProp (PContainer { agent = cp.whole; entity = cp.entity })
        | _ -> raise Missing_prop_info)
    | ConvertUnit (c, u) -> (
        match (go c, go u) with
        | AnyProp (PContainer cc), AnyProp (PUnitConv cu) ->
            let k, _ = cc.entity in
            AnyProp
              (PContainer { agent = cc.agent; entity = (k, Measured cu.to_unit) })
        | _ -> raise Missing_prop_info)
    | ComputeGcd (_, g) -> (
        match go g with
        | AnyProp (PGcd cg) ->
            AnyProp (PContainer { agent = cg.whole; entity = cg.entity })
        | _ -> raise Missing_prop_info)
    | ComputeLcd (_, l) -> (
        match go l with
        | AnyProp (PLcd cl) ->
            AnyProp (PContainer { agent = cl.whole; entity = cl.entity })
        | _ -> raise Missing_prop_info)
    | DirectProportion (r, prop) -> (
        match (go r, go prop) with
        | AnyProp (PCompRatio cr), AnyProp (PProportion cp) ->
            AnyProp
              (PCompRatio
                 { agent_a = cr.agent_a; agent_b = cr.agent_b; kind = cp.k2 })
        | _ -> raise Missing_prop_info)
    | InverseProportion (r, prop) -> (
        match (go r, go prop) with
        | AnyProp (PCompRatio cr), AnyProp (PProportion cp) ->
            AnyProp
              (PCompRatio
                 { agent_a = cr.agent_b; agent_b = cr.agent_a; kind = cp.k2 })
        | _ -> raise Missing_prop_info)
    | EvalExpr (_, f) -> (
        match go f with
        | AnyProp (PExprFormula cf) ->
            AnyProp (PContainer { agent = cf.target; entity = cf.entity })
        | _ -> raise Missing_prop_info)
    | EvalSequence (_, seq) -> (
        match go seq with
        | AnyProp (PSequenceRule cs) ->
            AnyProp (PContainer { agent = cs.seq; entity = cs.entity })
        | _ -> raise Missing_prop_info)
  in
  try Some (go root) with Missing_prop_info -> None

let conclusion_of : type p. p proof -> any_prop_info =
 fun p ->
  match conclusion_of_opt p with
  | Some info -> info
  | None ->
      failwith
        "conclusion_of: cannot extract prop_info from a PureAxiom proof"

let format_conclusion : type p. p proof -> string =
 fun p ->
  let (AnyProp info) = conclusion_of p in
  format_prop info

let rec depth : type p. p proof -> int =
  let d1 p = 1 + depth p in
  let d2 a b = 1 + max (depth a) (depth b) in
  let d3 a b c = 1 + max (depth a) (max (depth b) (depth c)) in
  function  
  | Axiom _ -> 0
  | PureAxiom -> 0
  | EqualAgent (p, eq) -> d2 p eq
  | SymAgentEq eq -> d1 eq
  | EqualEntity (p, eq) -> d2 p eq
  | QuotaGroupCount p -> d1 p
  | QuotaRemainder p -> d1 p
  | QuotaSize p -> d1 p
  | DeriveComp (a, b) -> d2 a b
  | ApplyComp (a, b) -> d2 a b
  | ApplyCompInvert (a, b) -> d2 a b
  | DeriveCompRatio (a, b) -> d2 a b
  | ApplyCompRatio (a, b) -> d2 a b
  | ApplyCompRatioInvert (a, b) -> d2 a b
  | PartFromCompAndRatio (a, b) -> d2 a b
  | DeriveAngle (a, b) -> d2 a b
  | DeriveAngleInvert (a, b) -> d2 a b
  | PartFromWhole (a, b) -> d2 a b
  | WholeFromPart (a, b) -> d2 a b
  | DeriveRatio (a, b) -> d2 a b
  | DeriveComplement (a, b) -> d2 a b
  | RatioToCompRatio r -> d1 r
  | Scale (a, b) -> d2 a b
  | ScaleInvert (a, b) -> d2 a b
  | Slide (a, b) -> d2 a b
  | SlideInvert (a, b) -> d2 a b
  | DeriveRate (a, b) -> d2 a b
  | ApplyRate (a, b) -> d2 a b
  | ApplyRateInvert (a, b) -> d2 a b
  | DeriveQuota (a, b) -> d2 a b
  | ConvertUnit (a, b) -> d2 a b
  | Round (a, b) -> d2 a b
  | ComputeGcd (xs, p) -> 1 + max (depth_list xs) (depth p)
  | ComputeLcd (xs, p) -> 1 + max (depth_list xs) (depth p)
  | DirectProportion (a, b) -> d2 a b
  | InverseProportion (a, b) -> d2 a b
  | EvalSequence (a, b) -> d2 a b
  | FromRatios { ratios; known; _ } -> d2 ratios known
  | DeriveCompDiff (a, b, c) -> d3 a b c
  | RecoverMinuend (a, b, c) -> d3 a b c
  | RecoverSubtrahend (a, b, c) -> d3 a b c
  | ApplySum (xs, p) -> 1 + max (depth_list xs) (depth p)
  | ApplyProduct (xs, p) -> 1 + max (depth_expr xs) (depth p)
  | EvalExpr (xs, p) -> 1 + max (depth_expr xs) (depth p)

and depth_list : type xs e. (xs, e) container_list -> int = function
  | CNil -> 0
  | CCons (h, t) -> max (depth h) (depth_list t)

and depth_expr : type xs. xs expr_inputs -> int = function
  | ENil -> 0
  | ECons (h, t) -> max (depth h) (depth_expr t)

let rec width : type p. p proof -> int =
  let w1 p = width p in
  let w2 a b = width a + width b in
  let w3 a b c = width a + width b + width c in
  function
  | Axiom _ -> 1
  | PureAxiom -> 1
  | EqualAgent (p, eq) -> w2 p eq
  | SymAgentEq eq -> w1 eq
  | EqualEntity (p, eq) -> w2 p eq
  | QuotaGroupCount p -> w1 p
  | QuotaRemainder p -> w1 p
  | QuotaSize p -> w1 p
  | DeriveComp (a, b) -> w2 a b
  | ApplyComp (a, b) -> w2 a b
  | ApplyCompInvert (a, b) -> w2 a b
  | DeriveCompRatio (a, b) -> w2 a b
  | ApplyCompRatio (a, b) -> w2 a b
  | ApplyCompRatioInvert (a, b) -> w2 a b
  | PartFromCompAndRatio (a, b) -> w2 a b
  | DeriveAngle (a, b) -> w2 a b
  | DeriveAngleInvert (a, b) -> w2 a b
  | PartFromWhole (a, b) -> w2 a b
  | WholeFromPart (a, b) -> w2 a b
  | DeriveRatio (a, b) -> w2 a b
  | DeriveComplement (a, b) -> w2 a b
  | RatioToCompRatio r -> w1 r
  | Scale (a, b) -> w2 a b
  | ScaleInvert (a, b) -> w2 a b
  | Slide (a, b) -> w2 a b
  | SlideInvert (a, b) -> w2 a b
  | DeriveRate (a, b) -> w2 a b
  | ApplyRate (a, b) -> w2 a b
  | ApplyRateInvert (a, b) -> w2 a b
  | DeriveQuota (a, b) -> w2 a b
  | ConvertUnit (a, b) -> w2 a b
  | Round (a, b) -> w2 a b
  | ComputeGcd (xs, p) -> width_list xs + width p
  | ComputeLcd (xs, p) -> width_list xs + width p
  | DirectProportion (a, b) -> w2 a b
  | InverseProportion (a, b) -> w2 a b
  | EvalSequence (a, b) -> w2 a b
  | FromRatios { ratios; known; _ } -> w2 ratios known
  | DeriveCompDiff (a, b, c) -> w3 a b c
  | RecoverMinuend (a, b, c) -> w3 a b c
  | RecoverSubtrahend (a, b, c) -> w3 a b c
  | ApplySum (xs, p) -> width_list xs + width p
  | ApplyProduct (xs, p) -> width_expr xs + width p
  | EvalExpr (xs, p) -> width_expr xs + width p

and width_list : type xs e. (xs, e) container_list -> int = function
  | CNil -> 0
  | CCons (h, t) -> width h + width_list t

and width_expr : type xs. xs expr_inputs -> int = function
  | ENil -> 0
  | ECons (h, t) -> width h + width_expr t

let print_deduction_tree (root : 'p proof) : unit =
  let step = ref 0 in
  let next () =
    incr step;
    !step
  in
  let rec go : type p. int -> p proof -> unit =
   fun indent node ->
    let pad = String.make (indent * 2) ' ' in
    let emit rule_name =
      let text =
        match conclusion_of_opt node with
        | Some (AnyProp res) -> format_prop res
        | None -> "<type-only>"
      in
      Printf.printf "%sStep %d [%s] ⊢ %s\n" pad (next ()) rule_name text
    in
    let emit1 name a =
      go (indent + 1) a;
      emit name
    in
    let emit2 name a b =
      go (indent + 1) a;
      go (indent + 1) b;
      emit name
    in
    let emit3 name a b c =
      go (indent + 1) a;
      go (indent + 1) b;
      go (indent + 1) c;
      emit name
    in
    match node with
    | Axiom info -> Printf.printf "%s[Axiom] %s\n" pad (format_prop info)
    | PureAxiom -> Printf.printf "%s[PureAxiom]\n" pad
    | EqualAgent (p, eq) -> emit2 "EQUAL-AGENT" p eq
    | SymAgentEq eq -> emit1 "SYM-AGENT-EQ" eq
    | EqualEntity (p, eq) -> emit2 "EQUAL-ENTITY" p eq
    | DeriveComp (a, b) -> emit2 "DERIVE-COMP" a b
    | ApplyComp (b, c) -> emit2 "APPLY-COMP" b c
    | ApplyCompInvert (a, c) -> emit2 "APPLY-COMP-INVERT" a c
    | DeriveCompRatio (a, b) -> emit2 "COMP-RATIO" a b
    | ApplyCompRatio (base, r) -> emit2 "APPLY-COMP-RATIO" base r
    | ApplyCompRatioInvert (a, r) -> emit2 "APPLY-COMP-RATIO-INVERT" a r
    | PartFromCompAndRatio (c, r) -> emit2 "PART-FROM-COMP-RATIO" c r
    | DeriveCompDiff (m, s, cd) -> emit3 "DERIVE-COMP-DIFF" m s cd
    | RecoverMinuend (s, d, cd) -> emit3 "RECOVER-MINUEND" s d cd
    | RecoverSubtrahend (m, d, cd) -> emit3 "RECOVER-SUBTRAHEND" m d cd
    | DeriveAngle (a, rel) -> emit2 "DERIVE-ANGLE" a rel
    | DeriveAngleInvert (b, rel) -> emit2 "DERIVE-ANGLE-INVERT" b rel
    | PartFromWhole (w, r) -> emit2 "PART-FROM-WHOLE" w r
    | WholeFromPart (p, r) -> emit2 "WHOLE-FROM-PART" p r
    | DeriveRatio (w, p) -> emit2 "DERIVE-RATIO" w p
    | DeriveComplement (r, c) -> emit2 "DERIVE-COMPLEMENT" r c
    | RatioToCompRatio r -> emit1 "RATIO-TO-COMP-RATIO" r
    | FromRatios { ratios; known; _ } -> emit2 "FROM-RATIOS" ratios known
    | Scale (c, f) -> emit2 "SCALE" c f
    | ScaleInvert (c, f) -> emit2 "SCALE-INVERT" c f
    | Slide (c, o) -> emit2 "SLIDE" c o
    | SlideInvert (c, o) -> emit2 "SLIDE-INVERT" c o
    | DeriveRate (v, b) -> emit2 "DERIVE-RATE" v b
    | ApplyRate (b, r) -> emit2 "APPLY-RATE" b r
    | ApplyRateInvert (v, r) -> emit2 "APPLY-RATE-INVERT" v r
    | DeriveQuota (i, q) -> emit2 "DERIVE-QUOTA" i q
    | QuotaGroupCount q -> emit1 "QUOTA-GROUP-COUNT" q
    | QuotaRemainder q -> emit1 "QUOTA-REMAINDER" q
    | QuotaSize q -> emit1 "QUOTA-SIZE" q
    | ApplySum (xs, s) ->
        go_list (indent + 1) xs;
        go (indent + 1) s;
        emit "SUM"
    | ApplyProduct (xs, p) ->
        go_expr (indent + 1) xs;
        go (indent + 1) p;
        emit "PRODUCT"
    | ConvertUnit (c, u) -> emit2 "CONVERT-UNIT" c u
    | Round (c, r) -> emit2 "ROUND" c r
    | ComputeGcd (xs, g) ->
        go_list (indent + 1) xs;
        go (indent + 1) g;
        emit "GCD"
    | ComputeLcd (xs, l) ->
        go_list (indent + 1) xs;
        go (indent + 1) l;
        emit "LCD"
    | DirectProportion (r, prop) -> emit2 "DIRECT-PROPORTION" r prop
    | InverseProportion (r, prop) -> emit2 "INVERSE-PROPORTION" r prop
    | EvalExpr (xs, f) ->
        go_expr (indent + 1) xs;
        go (indent + 1) f;
        emit "EVAL-EXPR"
    | EvalSequence (p, s) -> emit2 "EVAL-SEQUENCE" p s
  and go_list : type xs e. int -> (xs, e) container_list -> unit =
   fun indent -> function
    | CNil -> ()
    | CCons (h, t) ->
        go indent h;
        go_list indent t
  and go_expr : type xs. int -> xs expr_inputs -> unit =
   fun indent -> function
    | ENil -> ()
    | ECons (h, t) ->
        go indent h;
        go_expr indent t
  in
  go 0 root;
  Printf.printf "Summary: Hloubka = %d, Šířka = %d\n\n" (depth root) (width root)
