module SMap = Map.Make (String)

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

type t = {
  exprs : Smt_backend.real_expr SMap.t;
  ratios : Smt_backend.real_expr list SMap.t;
  unit_convs : float SMap.t;
  angle_rels : angle_transform SMap.t;
  rounds : round_mode SMap.t;
  formulas : (Smt_backend.real_expr list -> Smt_backend.real_expr) SMap.t;
  sequences : (Smt_backend.real_expr -> Smt_backend.real_expr) SMap.t;
}

let empty =
  {
    exprs = SMap.empty;
    ratios = SMap.empty;
    unit_convs = SMap.empty;
    angle_rels = SMap.empty;
    rounds = SMap.empty;
    formulas = SMap.empty;
    sequences = SMap.empty;
  }

let key_of_proof (type p) (p : p My_deduce.Rules.proof) : string =
  match My_deduce.Analyzer.conclusion_of_opt p with
  | Some (My_deduce.Witness.AnyProp info) -> My_deduce.Witness.format_prop info
  | None -> failwith "My_eval.Env: cannot bind a PureAxiom (missing prop_info)"

let bind_prop_expr key e env = { env with exprs = SMap.add key e env.exprs }
let bind_expr p e env = bind_prop_expr (key_of_proof p) e env
let bind_real p v env = bind_expr p (Smt_backend.real_v v) env
let bind_int p v env = bind_expr p (Smt_backend.real_v (float_of_int v)) env
let bind_rat p num den env = bind_expr p (Smt_backend.rat_v num den) env
let bind_sym p name env = bind_expr p (Smt_backend.real_const name) env

let bind_ratios p weights env =
  let exprs = List.map Smt_backend.real_v weights in
  { env with ratios = SMap.add (key_of_proof p) exprs env.ratios }

let bind_ratios_int p weights env =
  bind_ratios p (List.map float_of_int weights) env

let bind_unit_conv p factor env =
  { env with unit_convs = SMap.add (key_of_proof p) factor env.unit_convs }

let bind_angle_rel p ~forward ~backward env =
  {
    env with
    angle_rels = SMap.add (key_of_proof p) { forward; backward } env.angle_rels;
  }

let bind_round p mode env =
  { env with rounds = SMap.add (key_of_proof p) mode env.rounds }

let bind_formula p f env =
  { env with formulas = SMap.add (key_of_proof p) f env.formulas }

let bind_sequence p f env =
  { env with sequences = SMap.add (key_of_proof p) f env.sequences }

let find_expr key env = SMap.find_opt key env.exprs
let find_ratios key env = SMap.find_opt key env.ratios

let builtin_unit_factor ~from_unit ~to_unit =
  if from_unit = to_unit then Some 1.0
  else
    match (String.lowercase_ascii from_unit, String.lowercase_ascii to_unit) with
    (* Length *)
    | "km", "m" -> Some 1000.0
    | "m", "km" -> Some 0.001
    | "m", "dm" -> Some 10.0
    | "dm", "m" -> Some 0.1
    | "m", "cm" -> Some 100.0
    | "cm", "m" -> Some 0.01
    | "m", "mm" -> Some 1000.0
    | "mm", "m" -> Some 0.001
    | "dm", "cm" -> Some 10.0
    | "cm", "dm" -> Some 0.1
    | "cm", "mm" -> Some 10.0
    | "mm", "cm" -> Some 0.1
    (* Area *)
    | "km2", "m2" -> Some 1_000_000.0
    | "m2", "dm2" -> Some 100.0
    | "dm2", "m2" -> Some 0.01
    | "m2", "cm2" -> Some 10_000.0
    | "cm2", "m2" -> Some 0.0001
    | "dm2", "cm2" -> Some 100.0
    | "cm2", "dm2" -> Some 0.01
    | "cm2", "mm2" -> Some 100.0
    | "mm2", "cm2" -> Some 0.01
    | "ha", "m2" -> Some 10_000.0
    | "a", "m2" -> Some 100.0
    (* Volume *)
    | "m3", "dm3" | "m3", "l" -> Some 1000.0
    | "dm3", "m3" | "l", "m3" -> Some 0.001
    | "dm3", "l" | "l", "dm3" -> Some 1.0
    | "dm3", "cm3" | "l", "ml" | "dm3", "ml" -> Some 1000.0
    | "cm3", "dm3" | "ml", "l" | "cm3", "l" -> Some 0.001
    | "hl", "l" -> Some 100.0
    | "l", "hl" -> Some 0.01
    (* Time *)
    | "h", "min" -> Some 60.0
    | "min", "h" -> Some (1.0 /. 60.0)
    | "min", "s" -> Some 60.0
    | "s", "min" -> Some (1.0 /. 60.0)
    | "h", "s" -> Some 3600.0
    | "s", "h" -> Some (1.0 /. 3600.0)
    | "den", "h" | "d", "h" -> Some 24.0
    (* Mass *)
    | "t", "kg" -> Some 1000.0
    | "kg", "t" -> Some 0.001
    | "kg", "g" -> Some 1000.0
    | "g", "kg" -> Some 0.001
    | "kg", "dkg" -> Some 100.0
    | "dkg", "g" -> Some 10.0
    | _ -> None

let find_unit_conv ~key ~from_unit ~to_unit env =
  match SMap.find_opt key env.unit_convs with
  | Some f -> Some f
  | None -> builtin_unit_factor ~from_unit ~to_unit

let builtin_angle_rel rel =
  let r180 = Smtml.Typed.Real.v 180.0 in
  let r90 = Smtml.Typed.Real.v 90.0 in
  match String.lowercase_ascii (String.trim rel) with
  | "supplementary" | "vedlejší" | "doplňkový do 180" ->
      Some
        {
          forward = (fun a -> Smtml.Typed.Real.sub r180 a);
          backward = (fun b -> Smtml.Typed.Real.sub r180 b);
        }
  | "complementary" | "doplňkový" | "doplňkový do 90" ->
      Some
        {
          forward = (fun a -> Smtml.Typed.Real.sub r90 a);
          backward = (fun b -> Smtml.Typed.Real.sub r90 b);
        }
  | "corresponding" | "alternate" | "vertical" | "equal" | "souhlasný"
  | "střídavý" | "vrcholový" | "shodný" ->
      Some { forward = (fun a -> a); backward = (fun b -> b) }
  | _ -> None

let find_angle_rel ~key ~rel env =
  match SMap.find_opt key env.angle_rels with
  | Some t -> Some t
  | None -> builtin_angle_rel rel

let find_round key env =
  match SMap.find_opt key env.rounds with
  | Some m -> m
  | None -> Nearest

let find_formula key env = SMap.find_opt key env.formulas
let find_sequence key env = SMap.find_opt key env.sequences
