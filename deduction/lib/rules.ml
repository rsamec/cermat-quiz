open Predicates
open Witness

(* Homogeneous container list (same (kind, unit) entity) for N-ary sum *)
type (_, _) container_list =
  | CNil : (unit, 'e) container_list
  | CCons :
      ('a, 'e) container proof * ('rest, 'e) container_list
      -> ('a * 'rest, 'e) container_list

(* Heterogeneous container list for explicit-axiom Product and EvalExpr *)
and _ expr_inputs =
  | ENil : unit expr_inputs
  | ECons :
      ('a, 'e) container proof * 'rest expr_inputs
      -> (('a * 'e) * 'rest) expr_inputs

and _ proof =
  (* Leaf Axiom & Ceteris Paribus *)  
  | Axiom : 'p prop_info -> 'p proof
  | PureAxiom : 'p proof
  | EqualAgent :
      ('a, 'e) container proof * ('a, 'b, 'e) agent_eq proof
      -> ('b, 'e) container proof
  | SymAgentEq :
      ('a, 'b, 'e) agent_eq proof -> ('b, 'a, 'e) agent_eq proof
  | EqualEntity :
      ('a, 'k1 * 'u) container proof * ('a, 'k1, 'k2, 'u) entity_eq proof
      -> ('a, 'k2 * 'u) container proof

  (* 1. Porovnávání (Comparisons) *)
  | DeriveComp :
      ('a, 'e) container proof * ('b, 'e) container proof
      -> ('a, 'b, 'e) comp proof
  | ApplyComp :
      ('b, 'e) container proof * ('a, 'b, 'e) comp proof
      -> ('a, 'e) container proof
  | ApplyCompInvert :
      ('a, 'e) container proof * ('a, 'b, 'e) comp proof
      -> ('b, 'e) container proof
  | DeriveCompRatio :
      ('a, 'k * 'u) container proof * ('b, 'k * 'u) container proof
      -> ('a, 'b, 'k) comp_ratio proof
  | ApplyCompRatio :
      ('b, 'k * 'u) container proof * ('a, 'b, 'k) comp_ratio proof
      -> ('a, 'k * 'u) container proof
  | ApplyCompRatioInvert :
      ('a, 'k * 'u) container proof * ('a, 'b, 'k) comp_ratio proof
      -> ('b, 'k * 'u) container proof
  | PartFromCompAndRatio :
      ('a, 'b, 'k * 'u) comp proof * ('a, 'b, 'k) comp_ratio proof
      -> ('b, 'k * 'u) container proof
  | DeriveCompDiff :
      ('m, 'e) container proof
      * ('s, 'e) container proof
      * ('m, 's, 'd, 'e) comp_diff proof
      -> ('d, 'e) container proof
  | RecoverMinuend :
      ('s, 'e) container proof
      * ('d, 'e) container proof
      * ('m, 's, 'd, 'e) comp_diff proof
      -> ('m, 'e) container proof
  | RecoverSubtrahend :
      ('m, 'e) container proof
      * ('d, 'e) container proof
      * ('m, 's, 'd, 'e) comp_diff proof
      -> ('s, 'e) container proof
  | DeriveAngle :
      ('a, 'e) container proof * ('a, 'b, 'rel) comp_angle proof
      -> ('b, 'e) container proof
  | DeriveAngleInvert :
      ('b, 'e) container proof * ('a, 'b, 'rel) comp_angle proof
      -> ('a, 'e) container proof

  (* 2. Část z celku & Poměry (Ratio, Complement, N-ary Ratios) *)
  | PartFromWhole :
      ('w, 'k * 'u) container proof * ('w, 'p, 'k) ratio proof
      -> ('p, 'k * 'u) container proof
  | WholeFromPart :
      ('p, 'k * 'u) container proof * ('w, 'p, 'k) ratio proof
      -> ('w, 'k * 'u) container proof
  | DeriveRatio :
      ('w, 'k * 'u) container proof * ('p, 'k * 'u) container proof
      -> ('w, 'p, 'k) ratio proof
  | DeriveComplement :
      ('w, 'p, 'k) ratio proof * ('w, 'p, 'c, 'k) complement proof
      -> ('w, 'c, 'k) ratio proof
  | RatioToCompRatio :
      ('w, 'p, 'k) ratio proof -> ('w, 'p, 'k) comp_ratio proof
  | FromRatios : {
      ratios : ('w, 'parts, 'k) ratios proof;
      known : ('known, 'k * 'u) container proof;
      known_role : ('known, 'w, 'parts) ratio_role;
      target_role : ('target, 'w, 'parts) ratio_role;
    } -> ('target, 'k * 'u) container proof

  (* 3. Škálování & Posuny (Scale & Slide) *)
  | Scale :
      ('a, 'k * 'u) container proof * ('a, 'k) scale_factor proof
      -> ('a, 'k * 'u) container proof
  | ScaleInvert :
      ('a, 'k * 'u) container proof * ('a, 'k) scale_factor proof
      -> ('a, 'k * 'u) container proof
  | Slide :
      ('a, 'e) container proof * ('a, 'e) slide_offset proof
      -> ('a, 'e) container proof
  | SlideInvert :
      ('a, 'e) container proof * ('a, 'e) slide_offset proof
      -> ('a, 'e) container proof

  (* 4. Rozdělování (Rate & Quota with Remainder) *)
  | DeriveRate :
      ('a, 'e) container proof * ('a, 'be) container proof
      -> ('a, 'e, 'be) rate proof
  | ApplyRate :
      ('a, 'be) container proof * ('a, 'e, 'be) rate proof
      -> ('a, 'e) container proof
  | ApplyRateInvert :
      ('a, 'e) container proof * ('a, 'e, 'be) rate proof
      -> ('a, 'be) container proof
  | DeriveQuota :
      ('total, 'ie) container proof * ('group, 'ie) container proof
      -> ('total, 'group, 'gk * counted, 'ie) quota proof
  | QuotaGroupCount :
      ('total, 'group, 'ge, 'ie) quota proof
      -> ('group, 'ge) container proof
  | QuotaRemainder :
      ('total, 'group, 'ge, 'ie) quota proof
      -> (('total, 'group) rest_of, 'ie) container proof
  | QuotaSize :
      ('total, 'group, 'ge, 'ie) quota proof
      -> ('group, 'ie) container proof

  (* 6. Spojování (N-ary Sum & Explicit Heterogeneous Product) *)
  | ApplySum :
      ('parts, 'e) container_list * ('w, 'e) sum proof
      -> ('w, 'e) container proof
  | ApplyProduct :
      'factors expr_inputs * ('w, 'e) product proof
      -> ('w, 'e) container proof

  (* 7. Převod jednotek, Zaokrouhlování, GCD & LCD *)
  | ConvertUnit :
      ('a, 'k * 'u1 measured) container proof * ('u1, 'u2) unit_conv proof
      -> ('a, 'k * 'u2 measured) container proof
  | Round :
      ('a, 'e) container proof * round_spec proof
      -> ('a, 'e) container proof
  | ComputeGcd :
      ('parts, 'e) container_list * ('w, 'e) gcd proof
      -> ('w, 'e) container proof
  | ComputeLcd :
      ('parts, 'e) container_list * ('w, 'e) lcd proof
      -> ('w, 'e) container proof

  (* 8. Úměrnosti (Direct & Inverse Proportionality) *)
  | DirectProportion :
      ('a, 'b, 'k1) comp_ratio proof * ('k1, 'k2, direct) proportion proof
      -> ('a, 'b, 'k2) comp_ratio proof
  | InverseProportion :
      ('a, 'b, 'k1) comp_ratio proof * ('k1, 'k2, inverse) proportion proof
      -> ('a, 'b, 'k2) comp_ratio proof

  (* 9. Výrazy a posloupnosti (Explicit Heterogeneous Expressions & Sequences) *)
  | EvalExpr :
      'ins expr_inputs * ('target, 'e) expr_formula proof
      -> ('target, 'e) container proof
  | EvalSequence :
      ('pos, 'idx_e) container proof * ('seq, 'pos, 'e) sequence_rule proof
      -> ('seq, 'e) container proof

(* Ergonomic infix combinators *)
module Syntax = struct
  type 'e list_tag = private List_tag
  type prod_tag = private Prod_tag
  type expr_tag = private Expr_tag
  type diff_tag = private Diff_tag

  type (_, _, _) clist_op =
    | SumOp : (('w, 'e) sum proof, 'w, 'e) clist_op
    | GcdOp : (('w, 'e) gcd proof, 'w, 'e) clist_op
    | LcdOp : (('w, 'e) lcd proof, 'w, 'e) clist_op

  type (_, _, _) combiner =
    | ListAcc :
        ('spec, 'w, 'e) clist_op * ('parts, 'e) container_list
        -> ('e list_tag, 'spec, ('w, 'e) container proof) combiner
    | ProdAcc :
        'factors expr_inputs
        -> (prod_tag, ('w, 'e) product proof, ('w, 'e) container proof) combiner
    | ExprAcc :
        'ins expr_inputs
        -> ( expr_tag,
             ('target, 'e) expr_formula proof,
             ('target, 'e) container proof )
           combiner
    | DiffDeriveAcc :
        ('m, 'e) container proof * ('s, 'e) container proof
        -> ( diff_tag,
             ('m, 's, 'd, 'e) comp_diff proof,
             ('d, 'e) container proof )
           combiner
    | DiffMinuendAcc :
        ('s, 'e) container proof * ('d, 'e) container proof
        -> ( diff_tag,
             ('m, 's, 'd, 'e) comp_diff proof,
             ('m, 'e) container proof )
           combiner
    | DiffSubtrahendAcc :
        ('m, 'e) container proof * ('d, 'e) container proof
        -> ( diff_tag,
             ('m, 's, 'd, 'e) comp_diff proof,
             ('s, 'e) container proof )
           combiner

  type 'e dyn_container_list =
    | DynCList : ('parts, 'e) container_list -> 'e dyn_container_list

  type dyn_expr_inputs = DynExprInputs : 'factors expr_inputs -> dyn_expr_inputs

  let rec rev_container_list :
      type xs ys.
      (xs, 'e) container_list ->
      (ys, 'e) container_list ->
      'e dyn_container_list =
   fun xs acc ->
    match xs with
    | CNil -> DynCList acc
    | CCons (h, t) -> rev_container_list t (CCons (h, acc))

  let rec rev_expr_inputs :
      type xs ys. xs expr_inputs -> ys expr_inputs -> dyn_expr_inputs =
   fun xs acc ->
    match xs with
    | ENil -> DynExprInputs acc
    | ECons (h, t) -> rev_expr_inputs t (ECons (h, acc))

  let ( // ) a b = DeriveCompRatio (a, b)
  let ( --> ) r prop = DirectProportion (r, prop)
  let ( <-- ) r prop = InverseProportion (r, prop)
  let ( *@ ) b r = ApplyCompRatio (b, r)
  let ( /@ ) a r = ApplyCompRatioInvert (a, r)
  let ( *% ) b r = ApplyRate (b, r)
  let ( /% ) v r = ApplyRateInvert (v, r)
  let ( *^ ) c f = Scale (c, f)
  let ( /^ ) c f = ScaleInvert (c, f)
  let ( +^ ) c o = Slide (c, o)
  let ( -^ ) c o = SlideInvert (c, o)
  let sym eq = SymAgentEq eq
  let ( @= ) c eq = EqualAgent (c, eq)
  let ( @== ) c eq = EqualEntity (c, eq)
  let ( @* ) factors prod = ApplyProduct (factors, prod)
  let ( @+ ) parts sum = ApplySum (parts, sum)

  let ( -- ) m s = DiffDeriveAcc (m, s)
  let ( +. ) s d = DiffMinuendAcc (s, d)
  let ( -. ) m d = DiffSubtrahendAcc (m, d)

  let sum x = ListAcc (SumOp, CCons (x, CNil))
  let gcd x = ListAcc (GcdOp, CCons (x, CNil))
  let lcd x = ListAcc (LcdOp, CCons (x, CNil))

  let ( + ) :
      type a spec w e.
      (e list_tag, spec, (w, e) container proof) combiner ->
      (a, e) container proof ->
      (e list_tag, spec, (w, e) container proof) combiner =
   fun (ListAcc (op, xs)) x -> ListAcc (op, CCons (x, xs))

  let prod x = ProdAcc (ECons (x, ENil))

  let ( * )
      (ProdAcc xs :
        (prod_tag, ('w, 'e) product proof, ('w, 'e) container proof) combiner)
      (x : ('a, 'e_fac) container proof) :
      (prod_tag, ('w, 'e) product proof, ('w, 'e) container proof) combiner =
    ProdAcc (ECons (x, xs))

  let expr x = ExprAcc (ECons (x, ENil))

  let ( ++ )
      (ExprAcc xs :
        ( expr_tag,
          ('target, 'e) expr_formula proof,
          ('target, 'e) container proof )
        combiner)
      (x : ('a, 'e_in) container proof) :
      ( expr_tag,
        ('target, 'e) expr_formula proof,
        ('target, 'e) container proof )
      combiner =
    ExprAcc (ECons (x, xs))

  let ( =: ) : type tag spec out. (tag, spec, out) combiner -> spec -> out =
   fun acc spec ->
    match acc with
    | ListAcc (op, xs) -> (
        let (DynCList parts) = rev_container_list xs CNil in
        match op with
        | SumOp -> ApplySum (parts, spec)
        | GcdOp -> ComputeGcd (parts, spec)
        | LcdOp -> ComputeLcd (parts, spec))
    | ProdAcc xs ->
        let (DynExprInputs factors) = rev_expr_inputs xs ENil in
        ApplyProduct (factors, spec)
    | ExprAcc xs ->
        let (DynExprInputs ins) = rev_expr_inputs xs ENil in
        EvalExpr (ins, spec)
    | DiffDeriveAcc (m, s) -> DeriveCompDiff (m, s, spec)
    | DiffMinuendAcc (s, d) -> RecoverMinuend (s, d, spec)
    | DiffSubtrahendAcc (m, d) -> RecoverSubtrahend (m, d, spec)

  type before and after

  (* Smart konstruktor pro převod: vytvoří najednou sender_diff i receiver_diff *)
  let mk_transfer
      ~(sender : string)
      ~(receiver : string)
      ~(amount_agent : string)
      ~(entity : 'u entity) :
      ('s * before, 's * after, 'amt, 'k * 'u) comp_diff proof
      * ('r * after, 'r * before, 'amt, 'k * 'u) comp_diff proof =
    let s_diff =
      Axiom
        (PCompDiff
           {
             minuend = sender ^ " (před)";
             subtrahend = sender ^ " (po)";
             diff = amount_agent;
             entity;
           })
    in
    let r_diff =
      Axiom
        (PCompDiff
           {
             minuend = receiver ^ " (po)";
             subtrahend = receiver ^ " (před)";
             diff = amount_agent;
             entity;
           })
    in
    (s_diff, r_diff)
end
