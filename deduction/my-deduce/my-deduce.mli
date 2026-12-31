module Predicates : sig
  type 'u measured = private Measured_tag
  type counted = private Counted_tag
  type _ unit_spec =
      Counted : counted unit_spec
    | Measured : string -> 'u measured unit_spec
  type 'u entity = string * 'u unit_spec
  type ('agent, 'entity) container = private Container_tag
  [@@ocaml.doc "Quantity of an entity held by an agent. Example: (jana, jablko * counted) container"]
  type ('a, 'b, 'entity) comp = private Comp_tag
  [@@ocaml.doc "Additive comparison between two agents for the same entity. Example: (petr, jana, jablko * counted) comp"]
  type ('a, 'b, 'kind) comp_ratio = private Comp_ratio_tag
  [@@ocaml.doc "Multiplicative ratio comparison between two agents of the same kind. Example: (petr, jana, cena) comp_ratio"]
  type ('minuend, 'subtrahend, 'diff, 'entity) comp_diff = private
      Comp_diff_tag
  [@@ocaml.doc "Difference relation minuend - subtrahend = diff for an entity. Example: (prijezd, odjezd, nastoupili, lidi * counted) comp_diff"]
  type ('a, 'b, 'rel) comp_angle = private Comp_angle_tag
  [@@ocaml.doc "Geometric angle relation between two angles. Example: (alpha, beta, supplementary) comp_angle"]
  type ('whole, 'part, 'kind) ratio = private Ratio_tag
  [@@ocaml.doc "Part-to-whole ratio for a given kind. Example: (trida, divky, zak) ratio"]
  type ('whole, 'part, 'comp, 'kind) complement = private Complement_tag
  [@@ocaml.doc "Complementary part relation where whole = part + comp. Example: (trida, divky, chlapci, zak) complement"]
  type ('whole, 'parts, 'kind) ratios = private Ratios_tag
  [@@ocaml.doc "Multi-part ratio breakdown of a whole across a vector of parts. Example: (smes, p1 * (p2 * unit), hmotnost) ratios"]
  type ('agent, 'entity, 'base_entity) rate = private Rate_tag
  [@@ocaml.doc "Per-unit rate linking an entity to a base entity for an agent. Example: (auto, vzdalenost * km measured, cas * h measured) rate"]
  type ('total, 'group, 'group_entity, 'item_entity) quota = private Quota_tag
  [@@ocaml.doc "Grouping relation: total divided into groups of items. Example: (zasoba, balik, balik * counted, prkno * counted) quota"]
  type ('total, 'group) rest_of = private Rest_of_tag
  [@@ocaml.doc "Remainder relation between a total and a grouped/consumed portion. Example: (zasoba, spotreba) rest_of"]
  type ('whole, 'entity) sum = private Sum_tag
  [@@ocaml.doc "Sum of multiple container quantities forming a whole. Example: (celkem, cena * kc measured) sum"]
  type ('whole, 'entity) product = private Product_tag
  [@@ocaml.doc "Product of heterogeneous quantities forming a whole. Example: (obdelnik, obsah * cm2 measured) product"]
  type ('agent, 'kind) scale_factor = private Scale_factor_tag
  [@@ocaml.doc "Dimensionless scaling factor applied to an agent and kind. Example: (ctverec, delka) scale_factor"]
  type ('agent, 'entity) slide_offset = private Slide_offset_tag
  [@@ocaml.doc "Additive offset applied to shift an agent's entity quantity. Example: (teplota, stupen * c measured) slide_offset"]
  type ('from_unit, 'to_unit) unit_conv = private Unit_conv_tag
  [@@ocaml.doc "Unit conversion factor between two measured units. Example: (m measured, cm measured) unit_conv"]
  type round_spec = private Round_spec_tag
  [@@ocaml.doc "Rounding specification for an agent's quantity. Example: round_spec"]
  type ('whole, 'entity) gcd = private Gcd_tag
  [@@ocaml.doc "Greatest common divisor of multiple container quantities. Example: (dlazdice, delka * cm measured) gcd"]
  type ('whole, 'entity) lcd = private Lcd_tag
  [@@ocaml.doc "Least common multiple of multiple container quantities. Example: (interval, cas * min measured) lcd"]
  type ('k1, 'k2, 'inverse) proportion = private Proportion_tag
  [@@ocaml.doc "Direct or inverse proportionality between two kinds. Example: (delnici, dny, inverse) proportion"]
  type ('target, 'entity) expr_formula = private Expr_formula_tag
  [@@ocaml.doc "Explicit arithmetic expression formula computing a target entity. Example: (obvod, delka * cm measured) expr_formula"]
  type formula_name =
      Square_o
    | Square_a
    | Rectangle_o
    | Rectangle_a
    | Rectangle_b
    | Circle_o
    | Circle_r
    | Circle_d
    | Triangle_o
    | Triangle_a
    | Triangle_b
    | Triangle_c
    | Circle_S
    | Circle_r_from_S
    | Circle_d_from_S
    | Square_S
    | Square_a_from_S
    | Rectangle_S
    | Rectangle_a_from_S
    | Rectangle_b_from_S
    | Triangle_S
    | Triangle_b_from_S
    | Triangle_h_from_S
    | Cube_S
    | Cube_a_from_S
    | Cuboid_S
    | Cuboid_a_from_S
    | Cuboid_b_from_S
    | Cuboid_c_from_S
    | Cylinder_S
    | Cylinder_v_from_S
    | Sphere_S
    | Sphere_r_from_S
    | Cube_V
    | Cuboid_V
    | Cuboid_a_from_V
    | Cuboid_b_from_V
    | Cuboid_c_from_V
    | Cylinder_V
    | Cylinder_h_from_V
    | Cylinder_r_from_V
    | Sphere_V
    | Sphere_r_from_V
    | BaseArea_V
    | BaseArea_h_from_V
    | BaseArea_S_from_V
    | Speed_s
    | Speed_v
    | Speed_t
    | Square
    | Sqrt
    | Pythagoras_c
    | Pythagoras_a
  val string_of_formula : formula_name -> string
  type ('seq, 'pos, 'entity) sequence_rule = private Sequence_rule_tag
  [@@ocaml.doc "Sequence rule computing an element at a given position. Example: (rada, n, clen * counted) sequence_rule"]
  type ('a, 'b, 'entity) agent_eq = private Agent_eq_tag
  [@@ocaml.doc "Equality of an entity quantity between two agents. Example: (b_odjezd, c_prijezd, lidi * counted) agent_eq"]
  type ('a, 'k1, 'k2, 'u) entity_eq = private Entity_eq_tag
  [@@ocaml.doc "Equivalence between two entity kinds for the same agent and unit. Example: (nadrz, objem, kapacita, l measured) entity_eq"]
  type direct = private Direct_tag
  type inverse = private Inverse_tag
  type complementary = private Complementary_tag
  type supplementary = private Supplementary_tag
  type corresponding = private Corresponding_tag
  type ('x, 'xs) member =
      Here : ('x, 'x * 'rest) member
    | Next : ('x, 'rest) member -> ('x, 'head * 'rest) member
  type ('x, 'w, 'parts) ratio_role =
      Whole : ('w, 'w, 'parts) ratio_role
    | Part : ('x, 'parts) member -> ('x, 'w, 'parts) ratio_role
  type _ string_vec =
      Nil : unit string_vec
    | (::) : string * 'rest string_vec -> ('head * 'rest) string_vec
  val lookup_vec : ('x, 'xs) member -> 'xs string_vec -> string
end

module Witness : sig
  type _ prop_info =
      PContainer : { agent : string; entity : 'u Predicates.entity;
      } -> ('a, 'k * 'u) Predicates.container prop_info
    | PComp : { agent_a : string; agent_b : string;
        entity : 'u Predicates.entity;
      } -> ('a, 'b, 'k * 'u) Predicates.comp prop_info
    | PCompRatio : { agent_a : string; agent_b : string; kind : string;
      } -> ('a, 'b, 'k) Predicates.comp_ratio prop_info
    | PCompDiff : { minuend : string; subtrahend : string; diff : string;
        entity : 'u Predicates.entity;
      } -> ('m, 's, 'd, 'k * 'u) Predicates.comp_diff prop_info
    | PCompAngle : { angle_a : string; angle_b : string; rel : string;
      } -> ('a, 'b, 'rel) Predicates.comp_angle prop_info
    | PRatio : { whole : string; part : string; kind : string;
      } -> ('w, 'p, 'k) Predicates.ratio prop_info
    | PComplement : { whole : string; part : string; comp : string;
        kind : string;
      } -> ('w, 'p, 'c, 'k) Predicates.complement prop_info
    | PRatios : { whole : string; parts : 'parts Predicates.string_vec;
        kind : string;
      } -> ('w, 'parts, 'k) Predicates.ratios prop_info
    | PRate : { agent : string; entity : 'u Predicates.entity;
        base_entity : 'bu Predicates.entity;
      } -> ('a, 'k * 'u, 'bk * 'bu) Predicates.rate prop_info
    | PQuota : { total_agent : string; group_agent : string;
        group_entity : 'gu Predicates.entity;
        item_entity : 'iu Predicates.entity;
      } -> ('total, 'group, 'gk * 'gu, 'ik * 'iu) Predicates.quota prop_info
    | PSum : { whole : string; entity : 'u Predicates.entity;
      } -> ('w, 'k * 'u) Predicates.sum prop_info
    | PProduct : { whole : string; entity : 'u Predicates.entity;
      } -> ('w, 'k * 'u) Predicates.product prop_info
    | PScaleFactor : { agent : string; kind : string;
      } -> ('a, 'k) Predicates.scale_factor prop_info
    | PSlideOffset : { agent : string; entity : 'u Predicates.entity;
      } -> ('a, 'k * 'u) Predicates.slide_offset prop_info
    | PUnitConv : { from_unit : string; to_unit : string;
      } -> ('u1, 'u2) Predicates.unit_conv prop_info
    | PRoundSpec : { agent : string; } -> Predicates.round_spec prop_info
    | PGcd : { whole : string; entity : 'u Predicates.entity;
      } -> ('w, 'k * 'u) Predicates.gcd prop_info
    | PLcd : { whole : string; entity : 'u Predicates.entity;
      } -> ('w, 'k * 'u) Predicates.lcd prop_info
    | PProportion : { k1 : string; k2 : string; inverse : bool;
      } -> ('k1, 'k2, 'inv) Predicates.proportion prop_info
    | PExprFormula : { target : string; entity : 'u Predicates.entity;
        formula : Predicates.formula_name;
      } -> ('t, 'k * 'u) Predicates.expr_formula prop_info
    | PSequenceRule : { seq : string; entity : 'u Predicates.entity;
      } -> ('seq, 'pos, 'k * 'u) Predicates.sequence_rule prop_info
    | PAgentEq : { from_agent : string; to_agent : string;
        entity : 'u Predicates.entity;
      } -> ('a, 'b, 'k * 'u) Predicates.agent_eq prop_info
    | PEntityEq : { agent : string; from_kind : string; to_kind : string;
        unit_spec : 'u Predicates.unit_spec;
      } -> ('a, 'k1, 'k2, 'u) Predicates.entity_eq prop_info
  type any_prop_info = AnyProp : 'p prop_info -> any_prop_info
  val name_of_role :
    ('x, 'w, 'parts) Predicates.ratio_role ->
    ('w, 'parts, 'k) Predicates.ratios prop_info -> string
  val format_entity : 'u Predicates.entity -> string
  val format_prop : 'p prop_info -> string
end

module Rules : sig
  type (_, _) container_list =
      CNil : (unit, 'e) container_list
    | CCons : ('a, 'e) Predicates.container proof *
        ('rest, 'e) container_list -> ('a * 'rest, 'e) container_list
  and _ expr_inputs =
      ENil : unit expr_inputs
    | ECons : ('a, 'e) Predicates.container proof *
        'rest expr_inputs -> (('a * 'e) * 'rest) expr_inputs
  and _ proof =
      Axiom : 'p Witness.prop_info -> 'p proof
    | PureAxiom : 'p proof
    | EqualAgent : ('a, 'e) Predicates.container proof *
        ('a, 'b, 'e) Predicates.agent_eq proof -> ('b, 'e) Predicates.container
                                                  proof
    | SymAgentEq :
        ('a, 'b, 'e) Predicates.agent_eq proof -> ('b, 'a, 'e)
                                                  Predicates.agent_eq proof
    | EqualEntity : ('a, 'k1 * 'u) Predicates.container proof *
        ('a, 'k1, 'k2, 'u) Predicates.entity_eq proof -> ('a, 'k2 * 'u)
                                                         Predicates.container
                                                         proof
    | DeriveComp : ('a, 'e) Predicates.container proof *
        ('b, 'e) Predicates.container proof -> ('a, 'b, 'e) Predicates.comp
                                               proof
    | ApplyComp : ('b, 'e) Predicates.container proof *
        ('a, 'b, 'e) Predicates.comp proof -> ('a, 'e) Predicates.container
                                              proof
    | ApplyCompInvert : ('a, 'e) Predicates.container proof *
        ('a, 'b, 'e) Predicates.comp proof -> ('b, 'e) Predicates.container
                                              proof
    | DeriveCompRatio : ('a, 'k * 'u) Predicates.container proof *
        ('b, 'k * 'u) Predicates.container proof -> ('a, 'b, 'k)
                                                    Predicates.comp_ratio proof
    | ApplyCompRatio : ('b, 'k * 'u) Predicates.container proof *
        ('a, 'b, 'k) Predicates.comp_ratio proof -> ('a, 'k * 'u)
                                                    Predicates.container proof
    | ApplyCompRatioInvert : ('a, 'k * 'u) Predicates.container proof *
        ('a, 'b, 'k) Predicates.comp_ratio proof -> ('b, 'k * 'u)
                                                    Predicates.container proof
    | PartFromCompAndRatio : ('a, 'b, 'k * 'u) Predicates.comp proof *
        ('a, 'b, 'k) Predicates.comp_ratio proof -> ('b, 'k * 'u)
                                                    Predicates.container proof
    | DeriveCompDiff : ('m, 'e) Predicates.container proof *
        ('s, 'e) Predicates.container proof *
        ('m, 's, 'd, 'e) Predicates.comp_diff proof -> ('d, 'e)
                                                       Predicates.container
                                                       proof
    | RecoverMinuend : ('s, 'e) Predicates.container proof *
        ('d, 'e) Predicates.container proof *
        ('m, 's, 'd, 'e) Predicates.comp_diff proof -> ('m, 'e)
                                                       Predicates.container
                                                       proof
    | RecoverSubtrahend : ('m, 'e) Predicates.container proof *
        ('d, 'e) Predicates.container proof *
        ('m, 's, 'd, 'e) Predicates.comp_diff proof -> ('s, 'e)
                                                       Predicates.container
                                                       proof
    | DeriveAngle : ('a, 'e) Predicates.container proof *
        ('a, 'b, 'rel) Predicates.comp_angle proof -> ('b, 'e)
                                                      Predicates.container
                                                      proof
    | DeriveAngleInvert : ('b, 'e) Predicates.container proof *
        ('a, 'b, 'rel) Predicates.comp_angle proof -> ('a, 'e)
                                                      Predicates.container
                                                      proof
    | PartFromWhole : ('w, 'k * 'u) Predicates.container proof *
        ('w, 'p, 'k) Predicates.ratio proof -> ('p, 'k * 'u)
                                               Predicates.container proof
    | WholeFromPart : ('p, 'k * 'u) Predicates.container proof *
        ('w, 'p, 'k) Predicates.ratio proof -> ('w, 'k * 'u)
                                               Predicates.container proof
    | DeriveRatio : ('w, 'k * 'u) Predicates.container proof *
        ('p, 'k * 'u) Predicates.container proof -> ('w, 'p, 'k)
                                                    Predicates.ratio proof
    | DeriveComplement : ('w, 'p, 'k) Predicates.ratio proof *
        ('w, 'p, 'c, 'k) Predicates.complement proof -> ('w, 'c, 'k)
                                                        Predicates.ratio proof
    | RatioToCompRatio :
        ('w, 'p, 'k) Predicates.ratio proof -> ('w, 'p, 'k)
                                               Predicates.comp_ratio proof
    | FromRatios : { ratios : ('w, 'parts, 'k) Predicates.ratios proof;
        known : ('known, 'k * 'u) Predicates.container proof;
        known_role : ('known, 'w, 'parts) Predicates.ratio_role;
        target_role : ('target, 'w, 'parts) Predicates.ratio_role;
      } -> ('target, 'k * 'u) Predicates.container proof
    | Scale : ('a, 'k * 'u) Predicates.container proof *
        ('a, 'k) Predicates.scale_factor proof -> ('a, 'k * 'u)
                                                  Predicates.container proof
    | ScaleInvert : ('a, 'k * 'u) Predicates.container proof *
        ('a, 'k) Predicates.scale_factor proof -> ('a, 'k * 'u)
                                                  Predicates.container proof
    | Slide : ('a, 'e) Predicates.container proof *
        ('a, 'e) Predicates.slide_offset proof -> ('a, 'e) Predicates.container
                                                  proof
    | SlideInvert : ('a, 'e) Predicates.container proof *
        ('a, 'e) Predicates.slide_offset proof -> ('a, 'e) Predicates.container
                                                  proof
    | DeriveRate : ('a, 'e) Predicates.container proof *
        ('a, 'be) Predicates.container proof -> ('a, 'e, 'be) Predicates.rate
                                                proof
    | ApplyRate : ('a, 'be) Predicates.container proof *
        ('a, 'e, 'be) Predicates.rate proof -> ('a, 'e) Predicates.container
                                               proof
    | ApplyRateInvert : ('a, 'e) Predicates.container proof *
        ('a, 'e, 'be) Predicates.rate proof -> ('a, 'be) Predicates.container
                                               proof
    | DeriveQuota : ('total, 'ie) Predicates.container proof *
        ('group, 'ie) Predicates.container proof -> ('total, 'group,
                                                     'gk * Predicates.counted,
                                                     'ie)
                                                    Predicates.quota proof
    | QuotaGroupCount :
        ('total, 'group, 'ge, 'ie) Predicates.quota proof -> ('group, 'ge)
                                                             Predicates.container
                                                             proof
    | QuotaRemainder :
        ('total, 'group, 'ge, 'ie) Predicates.quota proof -> (('total, 'group)
                                                              Predicates.rest_of,
                                                              'ie)
                                                             Predicates.container
                                                             proof
    | QuotaSize :
        ('total, 'group, 'ge, 'ie) Predicates.quota proof -> ('group, 'ie)
                                                             Predicates.container
                                                             proof
    | ApplySum : ('parts, 'e) container_list *
        ('w, 'e) Predicates.sum proof -> ('w, 'e) Predicates.container proof
    | ApplyProduct : 'factors expr_inputs *
        ('w, 'e) Predicates.product proof -> ('w, 'e) Predicates.container
                                             proof
    | ConvertUnit :
        ('a, 'k * 'u1 Predicates.measured) Predicates.container proof *
        ('u1, 'u2) Predicates.unit_conv proof -> ('a,
                                                  'k * 'u2 Predicates.measured)
                                                 Predicates.container proof
    | Round : ('a, 'e) Predicates.container proof *
        Predicates.round_spec proof -> ('a, 'e) Predicates.container proof
    | ComputeGcd : ('parts, 'e) container_list *
        ('w, 'e) Predicates.gcd proof -> ('w, 'e) Predicates.container proof
    | ComputeLcd : ('parts, 'e) container_list *
        ('w, 'e) Predicates.lcd proof -> ('w, 'e) Predicates.container proof
    | DirectProportion : ('a, 'b, 'k1) Predicates.comp_ratio proof *
        ('k1, 'k2, Predicates.direct) Predicates.proportion proof -> ('a, 'b,
                                                                      'k2)
                                                                     Predicates.comp_ratio
                                                                     proof
    | InverseProportion : ('a, 'b, 'k1) Predicates.comp_ratio proof *
        ('k1, 'k2, Predicates.inverse) Predicates.proportion proof -> ('a, 'b,
                                                                      'k2)
                                                                      Predicates.comp_ratio
                                                                      proof
    | EvalExpr : 'ins expr_inputs *
        ('target, 'e) Predicates.expr_formula proof -> ('target, 'e)
                                                       Predicates.container
                                                       proof
    | EvalSequence : ('pos, 'idx_e) Predicates.container proof *
        ('seq, 'pos, 'e) Predicates.sequence_rule proof -> ('seq, 'e)
                                                           Predicates.container
                                                           proof
  module Syntax :
    sig
      type 'e list_tag = private List_tag
      type prod_tag = private Prod_tag
      type expr_tag = private Expr_tag
      type diff_tag = private Diff_tag
      type (_, _, _) clist_op =
          SumOp : (('w, 'e) Predicates.sum proof, 'w, 'e) clist_op
        | GcdOp : (('w, 'e) Predicates.gcd proof, 'w, 'e) clist_op
        | LcdOp : (('w, 'e) Predicates.lcd proof, 'w, 'e) clist_op
      type (_, _, _) combiner =
          ListAcc : ('spec, 'w, 'e) clist_op *
            ('parts, 'e) container_list -> ('e list_tag, 'spec,
                                            ('w, 'e) Predicates.container proof)
                                           combiner
        | ProdAcc :
            'factors expr_inputs -> (prod_tag,
                                     ('w, 'e) Predicates.product proof,
                                     ('w, 'e) Predicates.container proof)
                                    combiner
        | ExprAcc :
            'ins expr_inputs -> (expr_tag,
                                 ('target, 'e) Predicates.expr_formula proof,
                                 ('target, 'e) Predicates.container proof)
                                combiner
        | DiffDeriveAcc : ('m, 'e) Predicates.container proof *
            ('s, 'e) Predicates.container proof -> (diff_tag,
                                                    ('m, 's, 'd, 'e)
                                                    Predicates.comp_diff proof,
                                                    ('d, 'e)
                                                    Predicates.container proof)
                                                   combiner
        | DiffMinuendAcc : ('s, 'e) Predicates.container proof *
            ('d, 'e) Predicates.container proof -> (diff_tag,
                                                    ('m, 's, 'd, 'e)
                                                    Predicates.comp_diff proof,
                                                    ('m, 'e)
                                                    Predicates.container proof)
                                                   combiner
        | DiffSubtrahendAcc : ('m, 'e) Predicates.container proof *
            ('d, 'e) Predicates.container proof -> (diff_tag,
                                                    ('m, 's, 'd, 'e)
                                                    Predicates.comp_diff proof,
                                                    ('s, 'e)
                                                    Predicates.container proof)
                                                   combiner
      type 'e dyn_container_list =
          DynCList : ('parts, 'e) container_list -> 'e dyn_container_list
      type dyn_expr_inputs =
          DynExprInputs : 'factors expr_inputs -> dyn_expr_inputs
      val rev_container_list :
        ('xs, 'e) container_list ->
        ('ys, 'e) container_list -> 'e dyn_container_list
      val rev_expr_inputs :
        'xs expr_inputs -> 'ys expr_inputs -> dyn_expr_inputs
      val ( // ) :
        ('a, 'b * 'c) Predicates.container proof ->
        ('d, 'b * 'c) Predicates.container proof ->
        ('a, 'd, 'b) Predicates.comp_ratio proof
      val ( --> ) :
        ('a, 'b, 'c) Predicates.comp_ratio proof ->
        ('c, 'd, Predicates.direct) Predicates.proportion proof ->
        ('a, 'b, 'd) Predicates.comp_ratio proof
      val ( <-- ) :
        ('a, 'b, 'c) Predicates.comp_ratio proof ->
        ('c, 'd, Predicates.inverse) Predicates.proportion proof ->
        ('a, 'b, 'd) Predicates.comp_ratio proof
      val ( *@ ) :
        ('a, 'b * 'c) Predicates.container proof ->
        ('d, 'a, 'b) Predicates.comp_ratio proof ->
        ('d, 'b * 'c) Predicates.container proof
      val ( /@ ) :
        ('a, 'b * 'c) Predicates.container proof ->
        ('a, 'd, 'b) Predicates.comp_ratio proof ->
        ('d, 'b * 'c) Predicates.container proof
      val ( *% ) :
        ('a, 'b) Predicates.container proof ->
        ('a, 'c, 'b) Predicates.rate proof ->
        ('a, 'c) Predicates.container proof
      val ( /% ) :
        ('a, 'b) Predicates.container proof ->
        ('a, 'b, 'c) Predicates.rate proof ->
        ('a, 'c) Predicates.container proof
      val ( *^ ) :
        ('a, 'b * 'c) Predicates.container proof ->
        ('a, 'b) Predicates.scale_factor proof ->
        ('a, 'b * 'c) Predicates.container proof
      val ( /^ ) :
        ('a, 'b * 'c) Predicates.container proof ->
        ('a, 'b) Predicates.scale_factor proof ->
        ('a, 'b * 'c) Predicates.container proof
      val ( +^ ) :
        ('a, 'b) Predicates.container proof ->
        ('a, 'b) Predicates.slide_offset proof ->
        ('a, 'b) Predicates.container proof
      val ( -^ ) :
        ('a, 'b) Predicates.container proof ->
        ('a, 'b) Predicates.slide_offset proof ->
        ('a, 'b) Predicates.container proof
      val sym :
        ('a, 'b, 'c) Predicates.agent_eq proof ->
        ('b, 'a, 'c) Predicates.agent_eq proof
      val ( @= ) :
        ('a, 'b) Predicates.container proof ->
        ('a, 'c, 'b) Predicates.agent_eq proof ->
        ('c, 'b) Predicates.container proof
      val ( @== ) :
        ('a, 'b * 'c) Predicates.container proof ->
        ('a, 'b, 'd, 'c) Predicates.entity_eq proof ->
        ('a, 'd * 'c) Predicates.container proof
      val ( @* ) :
        'a expr_inputs ->
        ('b, 'c) Predicates.product proof ->
        ('b, 'c) Predicates.container proof
      val ( @+ ) :
        ('a, 'b) container_list ->
        ('c, 'b) Predicates.sum proof -> ('c, 'b) Predicates.container proof
      val ( -- ) :
        ('a, 'b) Predicates.container proof ->
        ('c, 'b) Predicates.container proof ->
        (diff_tag, ('a, 'c, 'd, 'b) Predicates.comp_diff proof,
         ('d, 'b) Predicates.container proof)
        combiner
      val ( +. ) :
        ('a, 'b) Predicates.container proof ->
        ('c, 'b) Predicates.container proof ->
        (diff_tag, ('d, 'a, 'c, 'b) Predicates.comp_diff proof,
         ('d, 'b) Predicates.container proof)
        combiner
      val ( -. ) :
        ('a, 'b) Predicates.container proof ->
        ('c, 'b) Predicates.container proof ->
        (diff_tag, ('a, 'd, 'c, 'b) Predicates.comp_diff proof,
         ('d, 'b) Predicates.container proof)
        combiner
      val sum :
        ('a, 'b) Predicates.container proof ->
        ('b list_tag, ('c, 'b) Predicates.sum proof,
         ('c, 'b) Predicates.container proof)
        combiner
      val gcd :
        ('a, 'b) Predicates.container proof ->
        ('b list_tag, ('c, 'b) Predicates.gcd proof,
         ('c, 'b) Predicates.container proof)
        combiner
      val lcd :
        ('a, 'b) Predicates.container proof ->
        ('b list_tag, ('c, 'b) Predicates.lcd proof,
         ('c, 'b) Predicates.container proof)
        combiner
      val ( + ) :
        ('e list_tag, 'spec, ('w, 'e) Predicates.container proof) combiner ->
        ('a, 'e) Predicates.container proof ->
        ('e list_tag, 'spec, ('w, 'e) Predicates.container proof) combiner
      val prod :
        ('a, 'b) Predicates.container proof ->
        (prod_tag, ('c, 'd) Predicates.product proof,
         ('c, 'd) Predicates.container proof)
        combiner
      val ( * ) :
        (prod_tag, ('w, 'e) Predicates.product proof,
         ('w, 'e) Predicates.container proof)
        combiner ->
        ('a, 'e_fac) Predicates.container proof ->
        (prod_tag, ('w, 'e) Predicates.product proof,
         ('w, 'e) Predicates.container proof)
        combiner
      val expr :
        ('a, 'b) Predicates.container proof ->
        (expr_tag, ('c, 'd) Predicates.expr_formula proof,
         ('c, 'd) Predicates.container proof)
        combiner
      val ( ++ ) :
        (expr_tag, ('target, 'e) Predicates.expr_formula proof,
         ('target, 'e) Predicates.container proof)
        combiner ->
        ('a, 'e_in) Predicates.container proof ->
        (expr_tag, ('target, 'e) Predicates.expr_formula proof,
         ('target, 'e) Predicates.container proof)
        combiner
      val ( =: ) : ('tag, 'spec, 'out) combiner -> 'spec -> 'out
      type before
      and after
      val mk_transfer :
        sender:string ->
        receiver:string ->
        amount_agent:string ->
        entity:'u Predicates.entity ->
        ('s * before, 's * after, 'amt, 'k * 'u) Predicates.comp_diff proof *
        ('r * after, 'r * before, 'amt, 'k * 'u) Predicates.comp_diff proof
    end
end

module Analyzer : sig
  exception Missing_prop_info
  val conclusion_of_opt : 'p Rules.proof -> Witness.any_prop_info option
  val conclusion_of : 'p Rules.proof -> Witness.any_prop_info
  val format_conclusion : 'p Rules.proof -> string
  val depth : 'p Rules.proof -> int
  val depth_list : ('xs, 'e) Rules.container_list -> int
  val depth_expr : 'xs Rules.expr_inputs -> int
  val width : 'p Rules.proof -> int
  val width_list : ('xs, 'e) Rules.container_list -> int
  val width_expr : 'xs Rules.expr_inputs -> int
  val print_deduction_tree : 'p Rules.proof -> unit
end

