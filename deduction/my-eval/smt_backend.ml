open Smtml

module Altergo_solver = Solver.Batch (Altergo_mappings)

type real_expr = Typed.real Typed.expr
type int_expr = int Typed.expr
type bool_expr = bool Typed.expr
type solver = Altergo_solver.t

let create_solver () = Altergo_solver.create ~logic:Logic.AUFLIRA ()

let add_constraint solver c =
  Altergo_solver.add solver [ Typed.Unsafe.unwrap c ]

let add_constraints solver cs =
  Altergo_solver.add solver (List.map Typed.Unsafe.unwrap cs)

let check solver assumptions =
  Altergo_solver.check solver (List.map Typed.Unsafe.unwrap assumptions)

let is_valid_given ~base prop =
  let s = create_solver () in
  add_constraints s base;
  add_constraint s (Typed.Bool.not prop);
  match Altergo_solver.check s [] with
  | `Unsat -> true
  | `Sat | `Unknown -> false

let real_v f = Typed.Real.v f

let rat_v num den =
  if den = 0 then invalid_arg "Smt_backend.rat_v: zero denominator";
  let n = Typed.Int.to_real (Typed.Int.v (Z.of_int num)) in
  let d = Typed.Int.to_real (Typed.Int.v (Z.of_int den)) in
  Typed.Real.div n d

let int_v i = Typed.Int.v (Z.of_int i)
let real_const name = Typed.const Typed.Types.real name
let int_const name = Typed.const Typed.Types.int name

let float_of_expr_value (e : Expr.t) : float option =
  match Expr.view e with
  | Val (Real f) -> Some f
  | Val (Int z) -> Some (Z.to_float z)
  | Val (Num (F64 i64)) -> Some (Int64.float_of_bits i64)
  | Val (Num (F32 i32)) -> Some (Int32.float_of_bits i32)
  | _ -> (
      let s = Expr.to_string e in
      match float_of_string_opt s with
      | Some f -> Some f
      | None -> (
          (* Handle rational string "num/den" if solver returns one *)
          match String.split_on_char '/' s with
          | [ a; b ] -> (
              match (float_of_string_opt (String.trim a), float_of_string_opt (String.trim b)) with
              | Some fa, Some fb when fb <> 0.0 -> Some (fa /. fb)
              | _ -> None)
          | _ -> None))

let z_of_expr_value (e : Expr.t) : Z.t option =
  match Expr.view e with
  | Val (Int z) -> Some z
  | Val (Real f) -> Some (Z.of_float f)
  | _ -> (
      let s = Expr.to_string e in
      try Some (Z.of_string (String.trim s)) with _ -> None)

let eval_real solver e =
  let v = Altergo_solver.get_value solver (Typed.Unsafe.unwrap e) in
  float_of_expr_value v

let eval_int solver e =
  let v = Altergo_solver.get_value solver (Typed.Unsafe.unwrap e) in
  z_of_expr_value v

let expr_to_string (e : real_expr) : string =
  Format.asprintf "%a" Expr.pp (Typed.Unsafe.unwrap e)

let bool_to_string (e : bool_expr) : string =
  Format.asprintf "%a" Expr.pp (Typed.Unsafe.unwrap e)
