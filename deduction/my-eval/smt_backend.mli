(** Thin wrapper around [Smtml] using [Alt-Ergo] as the underlying SMT solver. *)

type real_expr = Smtml.Typed.real Smtml.Typed.expr
type int_expr = int Smtml.Typed.expr
type bool_expr = bool Smtml.Typed.expr
type solver

val create_solver : unit -> solver
val add_constraint : solver -> bool_expr -> unit
val add_constraints : solver -> bool_expr list -> unit
val check : solver -> bool_expr list -> [ `Sat | `Unsat | `Unknown ]
val is_valid_given : base:bool_expr list -> bool_expr -> bool

val real_v : float -> real_expr
val rat_v : int -> int -> real_expr
val int_v : int -> int_expr
val real_const : string -> real_expr
val int_const : string -> int_expr

val eval_real : solver -> real_expr -> float option
val eval_int : solver -> int_expr -> Z.t option
val expr_to_string : real_expr -> string
val bool_to_string : bool_expr -> string
