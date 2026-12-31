open Predicates

type _ prop_info =  
  | PContainer : { agent : string; entity : 'u entity } -> ('a, 'k * 'u) container prop_info
  | PComp : { agent_a : string; agent_b : string; entity : 'u entity } -> ('a, 'b, 'k * 'u) comp prop_info
  | PCompRatio : { agent_a : string; agent_b : string; kind : string } -> ('a, 'b, 'k) comp_ratio prop_info
  | PCompDiff : { minuend : string; subtrahend : string; diff : string; entity : 'u entity } -> ('m, 's, 'd, 'k * 'u) comp_diff prop_info
  | PCompAngle : { angle_a : string; angle_b : string; rel : string } -> ('a, 'b, 'rel) comp_angle prop_info
  | PRatio : { whole : string; part : string; kind : string } -> ('w, 'p, 'k) ratio prop_info
  | PComplement : { whole : string; part : string; comp : string; kind : string } -> ('w, 'p, 'c, 'k) complement prop_info
  | PRatios : { whole : string; parts : 'parts string_vec; kind : string } -> ('w, 'parts, 'k) ratios prop_info
  | PRate : { agent : string; entity : 'u entity; base_entity : 'bu entity } -> ('a, 'k * 'u, 'bk * 'bu) rate prop_info
  | PQuota : { total_agent : string; group_agent : string; group_entity : 'gu entity; item_entity : 'iu entity } -> ('total, 'group, 'gk * 'gu, 'ik * 'iu) quota prop_info
  | PSum : { whole : string; entity : 'u entity } -> ('w, 'k * 'u) sum prop_info
  | PProduct : { whole : string; entity : 'u entity } -> ('w, 'k * 'u) product prop_info
  | PScaleFactor : { agent : string; kind : string } -> ('a, 'k) scale_factor prop_info
  | PSlideOffset : { agent : string; entity : 'u entity } -> ('a, 'k * 'u) slide_offset prop_info
  | PUnitConv : { from_unit : string; to_unit : string } -> ('u1, 'u2) unit_conv prop_info
  | PRoundSpec : { agent : string } -> round_spec prop_info
  | PGcd : { whole : string; entity : 'u entity } -> ('w, 'k * 'u) gcd prop_info
  | PLcd : { whole : string; entity : 'u entity } -> ('w, 'k * 'u) lcd prop_info
  | PProportion : { k1 : string; k2 : string; inverse : bool } -> ('k1, 'k2, 'inv) proportion prop_info
  | PExprFormula : { target : string; entity : 'u entity; formula : formula_name } -> ('t, 'k * 'u) expr_formula prop_info
  | PSequenceRule : { seq : string; entity : 'u entity } -> ('seq, 'pos, 'k * 'u) sequence_rule prop_info
  | PAgentEq : { from_agent : string; to_agent : string; entity : 'u entity } -> ('a, 'b, 'k * 'u) agent_eq prop_info
  | PEntityEq : { agent : string; from_kind : string; to_kind : string; unit_spec : 'u unit_spec } -> ('a, 'k1, 'k2, 'u) entity_eq prop_info

type any_prop_info = AnyProp : 'p prop_info -> any_prop_info

let name_of_role :
    type x w parts k.
    (x, w, parts) ratio_role -> (w, parts, k) ratios prop_info -> string =
 fun role (PRatios r) ->
  match role with
  | Whole -> r.whole
  | Part idx -> lookup_vec idx r.parts

let format_entity : type u. u entity -> string =
 fun (kind, unit_spec) ->
  match unit_spec with
  | Counted -> kind
  | Measured "" -> kind
  | Measured u -> if kind = "" then u else Printf.sprintf "%s [%s]" kind u

let format_prop : type p. p prop_info -> string = function
  | PContainer { agent; entity } ->
      Printf.sprintf "C(%s, %s)" agent (format_entity entity)
  | PComp { agent_a; agent_b; entity } ->
      Printf.sprintf "COMP(%s vs %s, %s)" agent_a agent_b (format_entity entity)
  | PCompRatio { agent_a; agent_b; kind } ->
      Printf.sprintf "COMP-RATIO(%s vs %s, %s)" agent_a agent_b kind
  | PCompDiff { minuend; subtrahend; diff; entity } ->
      Printf.sprintf "COMP-DIFF(%s - %s = %s, %s)" minuend subtrahend diff
        (format_entity entity)
  | PCompAngle { angle_a; angle_b; rel } ->
      Printf.sprintf "COMP-ANGLE(%s, %s, %s)" angle_a angle_b rel
  | PRatio { whole; part; kind } ->
      Printf.sprintf "RATIO(%s / %s, %s)" part whole kind
  | PComplement { whole; part; comp; kind } ->
      Printf.sprintf "COMPLEMENT(%s = %s \\ %s, %s)" comp whole part kind
  | PRatios { whole; kind; _ } ->
      Printf.sprintf "RATIOS(%s, %s)" whole kind
  | PRate { agent; entity; base_entity } ->
      Printf.sprintf "RATE(%s: %s / %s)" agent (format_entity entity)
        (format_entity base_entity)
  | PQuota { total_agent; group_agent; group_entity; item_entity } ->
      if total_agent = group_agent then
        Printf.sprintf "QUOTA(%s: %s po %s)" total_agent
          (format_entity group_entity)
          (format_entity item_entity)
      else
        Printf.sprintf "QUOTA(%s -> %s: %s po %s)" total_agent group_agent
          (format_entity group_entity)
          (format_entity item_entity)
  | PSum { whole; entity } ->
      Printf.sprintf "SUM(%s, %s)" whole (format_entity entity)
  | PProduct { whole; entity } ->
      Printf.sprintf "PRODUCT(%s, %s)" whole (format_entity entity)
  | PScaleFactor { agent; kind } ->
      Printf.sprintf "SCALE(%s, %s)" agent kind
  | PSlideOffset { agent; entity } ->
      Printf.sprintf "SLIDE(%s, %s)" agent (format_entity entity)
  | PUnitConv { from_unit; to_unit } ->
      Printf.sprintf "UNIT(%s -> %s)" from_unit to_unit
  | PRoundSpec { agent } -> Printf.sprintf "ROUND(%s)" agent
  | PGcd { whole; entity } ->
      Printf.sprintf "GCD(%s, %s)" whole (format_entity entity)
  | PLcd { whole; entity } ->
      Printf.sprintf "LCD(%s, %s)" whole (format_entity entity)
  | PProportion { k1; k2; inverse } ->
      let dir = if inverse then "nepřímá" else "přímá" in
      Printf.sprintf "PROPORTION[%s](%s <-> %s)" dir k1 k2
  | PExprFormula { target; entity; formula } ->
      Printf.sprintf "EVAL-EXPR(%s, %s, %s)" target (format_entity entity)
        (string_of_formula formula)
  | PSequenceRule { seq; entity } ->
      Printf.sprintf "SEQUENCE(%s, %s)" seq (format_entity entity)
  | PAgentEq { from_agent; to_agent; entity } ->
      Printf.sprintf "AGENT-EQ(%s = %s, %s)" from_agent to_agent
        (format_entity entity)
  | PEntityEq { agent; from_kind; to_kind; unit_spec } ->
      Printf.sprintf "ENTITY-EQ(%s: %s = %s)" agent
        (format_entity (from_kind, unit_spec))
        (format_entity (to_kind, unit_spec))
