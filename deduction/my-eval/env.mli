(** Environment mapping [My_deduce] axioms to numeric values, symbolic
    expressions, ratios, unit conversions, rounding modes, and formulas.
    This keeps numeric/SMT evaluation completely separated from deduction tree
    construction in [My_deduce]. *)

type round_mode =
  | Nearest
  | Floor
  | Ceil
  | Multiple_ceil of float
  | Multiple_floor of float

type angle_transform = {
  forward : Smt_backend.real_expr -> Smt_backend.real_expr;
  backward : Smt_backend.real_expr -> Smt_backend.real_expr;
}

type t

val empty : t

val bind_real : 'p My_deduce.Rules.proof -> float -> t -> t
val bind_int : 'p My_deduce.Rules.proof -> int -> t -> t
val bind_rat : 'p My_deduce.Rules.proof -> int -> int -> t -> t
val bind_sym : 'p My_deduce.Rules.proof -> string -> t -> t
val bind_expr : 'p My_deduce.Rules.proof -> Smt_backend.real_expr -> t -> t
val bind_prop_expr : string -> Smt_backend.real_expr -> t -> t

val bind_ratios :
  ('w, 'parts, 'k) My_deduce.Predicates.ratios My_deduce.Rules.proof ->
  float list ->
  t ->
  t

val bind_ratios_int :
  ('w, 'parts, 'k) My_deduce.Predicates.ratios My_deduce.Rules.proof ->
  int list ->
  t ->
  t

val bind_unit_conv :
  ('u1, 'u2) My_deduce.Predicates.unit_conv My_deduce.Rules.proof ->
  float ->
  t ->
  t

val bind_angle_rel :
  ('a, 'b, 'rel) My_deduce.Predicates.comp_angle My_deduce.Rules.proof ->
  forward:(Smt_backend.real_expr -> Smt_backend.real_expr) ->
  backward:(Smt_backend.real_expr -> Smt_backend.real_expr) ->
  t ->
  t

val bind_round :
  My_deduce.Predicates.round_spec My_deduce.Rules.proof ->
  round_mode ->
  t ->
  t

val bind_formula :
  ('target, 'e) My_deduce.Predicates.expr_formula My_deduce.Rules.proof ->
  (Smt_backend.real_expr list -> Smt_backend.real_expr) ->
  t ->
  t

val bind_sequence :
  ('seq, 'pos, 'e) My_deduce.Predicates.sequence_rule My_deduce.Rules.proof ->
  (Smt_backend.real_expr -> Smt_backend.real_expr) ->
  t ->
  t

(** {1 Internal Lookups} *)

val find_expr : string -> t -> Smt_backend.real_expr option
val find_ratios : string -> t -> Smt_backend.real_expr list option
val find_unit_conv : key:string -> from_unit:string -> to_unit:string -> t -> float option
val find_angle_rel : key:string -> rel:string -> t -> angle_transform option
val find_round : string -> t -> round_mode
val find_formula : string -> t -> (Smt_backend.real_expr list -> Smt_backend.real_expr) option
val find_sequence : string -> t -> (Smt_backend.real_expr -> Smt_backend.real_expr) option
