open Deduction.Predicates
open Deduction.Witness
open Deduction.Rules
open Deduction.Analyzer

let parking = "zaplněné parkoviště"
let spaces = ("parkovací místo", Counted)
let cars = ("osobní auto", Counted)
let buses = ("autobus", Counted)

let count agent entity = Axiom (PContainer { agent; entity })

let bus_footprint agent =
  (* Jeden autobus zabírá čtyři parkovací místa. *)
  Axiom (PRate { agent; entity = spaces; base_entity = buses })

let solve capacity car_spaces bus_count footprint reference_count sum_spec
    proportion =
  let bus_spaces = ApplyRate (bus_count, footprint) in
  let reference_spaces =
    ApplySum (CCons (car_spaces, CCons (bus_spaces, CNil)), sum_spec)
  in
  let space_ratio = DeriveCompRatio (capacity, reference_spaces) in
  let count_ratio = DirectProportion (space_ratio, proportion) in
  ApplyCompRatio (reference_count, count_ratio)

let solve_7_1 capacity car_spaces bus_count footprint car_count =
  let whole = "skupina 7.1" in
  let sum_spec = Axiom (PSum { whole; entity = spaces }) in
  let proportion =
    Axiom (PProportion { k1 = fst spaces; k2 = fst cars; inverse = false })
  in
  solve capacity car_spaces bus_count footprint car_count sum_spec proportion

let solve_7_2 capacity car_spaces bus_count footprint =
  let whole = "skupina 7.2" in
  let sum_spec = Axiom (PSum { whole; entity = spaces }) in
  let proportion =
    Axiom (PProportion { k1 = fst spaces; k2 = fst buses; inverse = false })
  in
  solve capacity car_spaces bus_count footprint bus_count sum_spec proportion

let () =
  (* Číselné hodnoty axiomů jsou v komentářích: rozhraní knihovny
     ukládá do predikátů názvy a jednotky, nikoli číselné hodnoty. *)
  let capacity = count parking spaces in (* 105 míst *)

  (* 7.1: skupinu tvoří jedno auto a jeden autobus.
     Zabírá 1 + 4 = 5 míst. Na parkovišti je 105 / 5 = 21 aut. *)
  let car_spaces_1 = count "místa pro auta ve skupině 7.1" spaces in (* 1 *)
  let bus_agent_1 = "autobusy ve skupině 7.1" in
  let bus_count_1 = count bus_agent_1 buses in (* 1 *)
  let car_count_1 = count "skupina 7.1" cars in (* 1 *)
  let answer_1 =
    solve_7_1 capacity car_spaces_1 bus_count_1
      (bus_footprint bus_agent_1) car_count_1
  in

  (* 7.2: na čtyři autobusy připadá pět aut.
     Skupina zabírá 5 + 4 * 4 = 21 míst, tedy (105 / 21) * 4 = 20 autobusů. *)
  let car_spaces_2 = count "místa pro auta ve skupině 7.2" spaces in (* 5 *)
  let bus_agent_2 = "skupina 7.2" in
  let bus_count_2 = count bus_agent_2 buses in (* 4 *)
  let answer_2 =
    solve_7_2 capacity car_spaces_2 bus_count_2 (bus_footprint bus_agent_2)
  in
  print_endline "7.1";
  print_deduction_tree answer_1;
  print_endline "7.2";
  print_deduction_tree answer_2

