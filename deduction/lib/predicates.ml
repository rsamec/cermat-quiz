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
type (!'a, !'b, !'entity) comp = private Comp_tag
type (!'a, !'b, !'kind) comp_ratio = private Comp_ratio_tag
type (!'minuend, !'subtrahend, !'diff, !'entity) comp_diff = private Comp_diff_tag
type (!'a, !'b, !'rel) comp_angle = private Comp_angle_tag

type (!'whole, !'part, !'kind) ratio = private Ratio_tag
type (!'whole, !'part, !'comp, !'kind) complement = private Complement_tag
type (!'whole, !'parts, !'kind) ratios = private Ratios_tag

type (!'agent, !'entity, !'base_entity) rate = private Rate_tag
type (!'total, !'group, !'group_entity, !'item_entity) quota = private Quota_tag
type (!'total, !'group) rest_of = private Rest_of_tag

type (!'whole, !'entity) sum = private Sum_tag
type (!'whole, !'entity) product = private Product_tag
type (!'agent, !'kind) scale_factor = private Scale_factor_tag
type (!'agent, !'entity) slide_offset = private Slide_offset_tag

type (!'from_unit, !'to_unit) unit_conv = private Unit_conv_tag
type round_spec = private Round_spec_tag
type (!'whole, !'entity) gcd = private Gcd_tag
type (!'whole, !'entity) lcd = private Lcd_tag
type (!'k1, !'k2, !'inverse) proportion = private Proportion_tag
type (!'target, !'entity) expr_formula = private Expr_formula_tag
type (!'seq, !'pos, !'entity) sequence_rule = private Sequence_rule_tag
type (!'a, !'b, !'entity) agent_eq = private Agent_eq_tag
type (!'a, !'k1, !'k2, !'u) entity_eq = private Entity_eq_tag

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
