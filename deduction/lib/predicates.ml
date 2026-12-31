(* =========================================================================
   Injective Phantom Predicates with Connected entity = (kind, unit_slot)
   - 'entity : connected ('kind * 'unit_slot) tuple
   - 'kind   : semantic entity (e.g. délka, obsah, objem, cena, slepice)
   - 'unit_slot :
       'u measured  for unit-bearing quantities (cm, cm2, cm3, Kč, %)
       counted      for bare counted items without a measurement unit
   ========================================================================= *)

(* Unit slot phantom tags *)
type 'u measured = private Measured_tag
type counted = private Counted_tag

(* GADT unit descriptor connecting runtime unit info to the phantom unit slot *)
type _ unit_spec =
  | Counted : counted unit_spec
  | Measured : string -> 'u measured unit_spec

(* Value-level connected entity: (kind, unit_spec) *)
type 'u entity = string * 'u unit_spec

(* Basic quantity & comparison predicates *)
(* lib/predicates.ml *)
type (!'agent, !'entity) container = private Container_tag
[@@ocaml.doc "Quantity of an entity held by an agent. Example: (jana, jablko * counted) container"]
type (!'a, !'b, !'entity) comp = private Comp_tag
[@@ocaml.doc "Additive comparison between two agents for the same entity. Example: (petr, jana, jablko * counted) comp"]
type (!'a, !'b, !'kind) comp_ratio = private Comp_ratio_tag
[@@ocaml.doc "Multiplicative ratio comparison between two agents of the same kind. Example: (petr, jana, cena) comp_ratio"]
type (!'minuend, !'subtrahend, !'diff, !'entity) comp_diff = private Comp_diff_tag
[@@ocaml.doc "Difference relation minuend - subtrahend = diff for an entity. Example: (prijezd, odjezd, nastoupili, lidi * counted) comp_diff"]
type (!'a, !'b, !'rel) comp_angle = private Comp_angle_tag
[@@ocaml.doc "Geometric angle relation between two angles. Example: (alpha, beta, supplementary) comp_angle"]

type (!'whole, !'part, !'kind) ratio = private Ratio_tag
[@@ocaml.doc "Part-to-whole ratio for a given kind. Example: (trida, divky, zak) ratio"]
type (!'whole, !'part, !'comp, !'kind) complement = private Complement_tag
[@@ocaml.doc "Complementary part relation where whole = part + comp. Example: (trida, divky, chlapci, zak) complement"]
type (!'whole, !'parts, !'kind) ratios = private Ratios_tag
[@@ocaml.doc "Multi-part ratio breakdown of a whole across a vector of parts. Example: (smes, p1 * (p2 * unit), hmotnost) ratios"]

type (!'agent, !'entity, !'base_entity) rate = private Rate_tag
[@@ocaml.doc "Per-unit rate linking an entity to a base entity for an agent. Example: (auto, vzdalenost * km measured, cas * h measured) rate"]
type (!'total, !'group, !'group_entity, !'item_entity) quota = private Quota_tag
[@@ocaml.doc "Grouping relation: total divided into groups of items. Example: (zasoba, balik, balik * counted, prkno * counted) quota"]
type (!'total, !'group) rest_of = private Rest_of_tag
[@@ocaml.doc "Remainder relation between a total and a grouped/consumed portion. Example: (zasoba, spotreba) rest_of"]

type (!'whole, !'entity) sum = private Sum_tag
[@@ocaml.doc "Sum of multiple container quantities forming a whole. Example: (celkem, cena * kc measured) sum"]
type (!'whole, !'entity) product = private Product_tag
[@@ocaml.doc "Product of heterogeneous quantities forming a whole. Example: (obdelnik, obsah * cm2 measured) product"]
type (!'agent, !'kind) scale_factor = private Scale_factor_tag
[@@ocaml.doc "Dimensionless scaling factor applied to an agent and kind. Example: (ctverec, delka) scale_factor"]
type (!'agent, !'entity) slide_offset = private Slide_offset_tag
[@@ocaml.doc "Additive offset applied to shift an agent's entity quantity. Example: (teplota, stupen * c measured) slide_offset"]

type (!'from_unit, !'to_unit) unit_conv = private Unit_conv_tag
[@@ocaml.doc "Unit conversion factor between two measured units. Example: (m measured, cm measured) unit_conv"]
type round_spec = private Round_spec_tag
[@@ocaml.doc "Rounding specification for an agent's quantity. Example: round_spec"]
type (!'whole, !'entity) gcd = private Gcd_tag
[@@ocaml.doc "Greatest common divisor of multiple container quantities. Example: (dlazdice, delka * cm measured) gcd"]
type (!'whole, !'entity) lcd = private Lcd_tag
[@@ocaml.doc "Least common multiple of multiple container quantities. Example: (interval, cas * min measured) lcd"]
type (!'k1, !'k2, !'inverse) proportion = private Proportion_tag
[@@ocaml.doc "Direct or inverse proportionality between two kinds. Example: (delnici, dny, inverse) proportion"]
type (!'target, !'entity) expr_formula = private Expr_formula_tag
[@@ocaml.doc "Explicit arithmetic expression formula computing a target entity. Example: (obvod, delka * cm measured) expr_formula"]

(** Allowed named formulas from [formulaRegistry] (plus algebraic/geometric extensions). *)
type formula_name =
  (* circumReference *)
  | Square_o | Square_a
  | Rectangle_o | Rectangle_a | Rectangle_b
  | Circle_o | Circle_r | Circle_d
  | Triangle_o | Triangle_a | Triangle_b | Triangle_c
  (* surfaceArea *)
  | Circle_S | Circle_r_from_S | Circle_d_from_S
  | Square_S | Square_a_from_S
  | Rectangle_S | Rectangle_a_from_S | Rectangle_b_from_S
  | Triangle_S | Triangle_b_from_S | Triangle_h_from_S
  | Cube_S | Cube_a_from_S
  | Cuboid_S | Cuboid_a_from_S | Cuboid_b_from_S | Cuboid_c_from_S
  | Cylinder_S | Cylinder_v_from_S
  | Sphere_S | Sphere_r_from_S
  (* volume *)
  | Cube_V
  | Cuboid_V | Cuboid_a_from_V | Cuboid_b_from_V | Cuboid_c_from_V
  | Cylinder_V | Cylinder_h_from_V | Cylinder_r_from_V
  | Sphere_V | Sphere_r_from_V
  | BaseArea_V | BaseArea_h_from_V | BaseArea_S_from_V
  (* speed *)
  | Speed_s | Speed_v | Speed_t
  (* squareRoot *)
  | Square | Sqrt
  (* extensions *)
  | Pythagoras_c | Pythagoras_a

let string_of_formula = function
  | Square_o -> "circumReference.square.o"
  | Square_a -> "circumReference.square.a"
  | Rectangle_o -> "circumReference.rectangle.o"
  | Rectangle_a -> "circumReference.rectangle.a"
  | Rectangle_b -> "circumReference.rectangle.b"
  | Circle_o -> "circumReference.circle.o"
  | Circle_r -> "circumReference.circle.r"
  | Circle_d -> "circumReference.circle.d"
  | Triangle_o -> "circumReference.triangle.o"
  | Triangle_a -> "circumReference.triangle.a"
  | Triangle_b -> "circumReference.triangle.b"
  | Triangle_c -> "circumReference.triangle.c"
  | Circle_S -> "surfaceArea.circle.S"
  | Circle_r_from_S -> "surfaceArea.circle.r"
  | Circle_d_from_S -> "surfaceArea.circle.d"
  | Square_S -> "surfaceArea.square.S"
  | Square_a_from_S -> "surfaceArea.square.a"
  | Rectangle_S -> "surfaceArea.rectangle.S"
  | Rectangle_a_from_S -> "surfaceArea.rectangle.a"
  | Rectangle_b_from_S -> "surfaceArea.rectangle.b"
  | Triangle_S -> "surfaceArea.triangle.S"
  | Triangle_b_from_S -> "surfaceArea.triangle.b"
  | Triangle_h_from_S -> "surfaceArea.triangle.h"
  | Cube_S -> "surfaceArea.cube.S"
  | Cube_a_from_S -> "surfaceArea.cube.a"
  | Cuboid_S -> "surfaceArea.cuboid.S"
  | Cuboid_a_from_S -> "surfaceArea.cuboid.a"
  | Cuboid_b_from_S -> "surfaceArea.cuboid.b"
  | Cuboid_c_from_S -> "surfaceArea.cuboid.c"
  | Cylinder_S -> "surfaceArea.cylinder.S"
  | Cylinder_v_from_S -> "surfaceArea.cylinder.v"
  | Sphere_S -> "surfaceArea.sphere.S"
  | Sphere_r_from_S -> "surfaceArea.sphere.r"
  | Cube_V -> "volume.cube.V"
  | Cuboid_V -> "volume.cuboid.V"
  | Cuboid_a_from_V -> "volume.cuboid.a"
  | Cuboid_b_from_V -> "volume.cuboid.b"
  | Cuboid_c_from_V -> "volume.cuboid.c"
  | Cylinder_V -> "volume.cylinder.V"
  | Cylinder_h_from_V -> "volume.cylinder.h"
  | Cylinder_r_from_V -> "volume.cylinder.r"
  | Sphere_V -> "volume.sphere.V"
  | Sphere_r_from_V -> "volume.sphere.r"
  | BaseArea_V -> "volume.baseArea.V"
  | BaseArea_h_from_V -> "volume.baseArea.h"
  | BaseArea_S_from_V -> "volume.baseArea.S"
  | Speed_s -> "speed.s"
  | Speed_v -> "speed.v"
  | Speed_t -> "speed.t"
  | Square -> "squareRoot.y"
  | Sqrt -> "squareRoot.x"
  | Pythagoras_c -> "pythagoras.c"
  | Pythagoras_a -> "pythagoras.a"
type (!'seq, !'pos, !'entity) sequence_rule = private Sequence_rule_tag
[@@ocaml.doc "Sequence rule computing an element at a given position. Example: (rada, n, clen * counted) sequence_rule"]
type (!'a, !'b, !'entity) agent_eq = private Agent_eq_tag
[@@ocaml.doc "Equality of an entity quantity between two agents. Example: (b_odjezd, c_prijezd, lidi * counted) agent_eq"]
type (!'a, !'k1, !'k2, !'u) entity_eq = private Entity_eq_tag
[@@ocaml.doc "Equivalence between two entity kinds for the same agent and unit. Example: (nadrz, objem, kapacita, l measured) entity_eq"]

(* Direction and angle relation phantom tags *)
type direct = private Direct_tag
type inverse = private Inverse_tag
type complementary = private Complementary_tag
type supplementary = private Supplementary_tag
type corresponding = private Corresponding_tag

(* =========================================================================
   Heterogeneous Lists & Inductive Membership Witnesses
   ========================================================================= *)

type ('x, 'xs) member =
  | Here : ('x, 'x * 'rest) member
  | Next : ('x, 'rest) member -> ('x, 'head * 'rest) member

type ('x, 'w, 'parts) ratio_role =
  | Whole : ('w, 'w, 'parts) ratio_role
  | Part : ('x, 'parts) member -> ('x, 'w, 'parts) ratio_role

type _ string_vec =
  | Nil : unit string_vec
  | ( :: ) : string * 'rest string_vec -> ('head * 'rest) string_vec

let rec lookup_vec : type x xs. (x, xs) member -> xs string_vec -> string =
 fun idx vec ->
  match (idx, vec) with
  | Here, h :: _ -> h
  | Next rest, _ :: t -> lookup_vec rest t
