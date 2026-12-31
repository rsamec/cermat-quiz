(** Evaluates and verifies [My_deduce] deduction trees using [Smtml] and [Alt-Ergo]. *)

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

(** [eval ?strict env proof] evaluates every inference rule in [proof] under the
    axiom bindings in [env], solves and verifies all generated constraints via
    Alt-Ergo, and returns the evaluated root value along with the step-by-step
    verification trace.

    If [strict] is [true] (default [false]), unbound numeric axioms raise an
    error instead of creating fresh symbolic variables. *)
val eval : ?strict:bool -> Env.t -> 'p My_deduce.Rules.proof -> result

(** [verify ?strict ~expected env proof] evaluates [proof] and additionally
    proves via Alt-Ergo that the root conclusion equals [expected] (i.e.
    [root <> expected] is unsatisfiable under the deduction constraints). *)
val verify :
  ?strict:bool ->
  expected:float ->
  Env.t ->
  'p My_deduce.Rules.proof ->
  result

(** [verify_rat ?strict ~num ~den env proof] is like [verify] for an exact
    rational [num / den]. *)
val verify_rat :
  ?strict:bool ->
  num:int ->
  den:int ->
  Env.t ->
  'p My_deduce.Rules.proof ->
  result

(** [eval_packed ?strict env packed] evaluates an existentially packed proof. *)
val eval_packed : ?strict:bool -> Env.t -> packed_proof -> result

(** [pp_result fmt res] pretty-prints the evaluation result and all verified
    steps. *)
val pp_result : Format.formatter -> result -> unit

(** [print_result res] prints the evaluation result to [stdout]. *)
val print_result : result -> unit
