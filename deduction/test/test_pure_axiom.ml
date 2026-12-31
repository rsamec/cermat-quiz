open Deduction.Predicates
open Deduction.Rules
open Deduction.Rules.Syntax
open Deduction.Analyzer

let assert_metrics label proof ~expected_depth ~expected_width =
  let d = depth proof and w = width proof in
  if d <> expected_depth || w <> expected_width then
    failwith
      (Printf.sprintf
         "[%s] Expected (depth=%d, width=%d), got (depth=%d, width=%d)"
         label expected_depth expected_width d w)

let assert_no_prop_info label proof =
  if conclusion_of_opt proof <> None then
    failwith (Printf.sprintf "[%s] Expected conclusion_of_opt = None" label);
  match conclusion_of proof with
  | _ -> failwith (Printf.sprintf "[%s] Expected conclusion_of to raise" label)
  | exception Failure _ -> ()

(* Pure type-only WorkersWork proof using PureAxiom and structured state *)
module WorkersWorkPure = struct
  type drevorubec and strom and den
  type l1 and l2
  type s1 and s2

  let p2 : (l1 * s1, den * counted) container proof = PureAxiom
  let p3 : ('l * s1, strom * counted) container proof = PureAxiom
  let p5 : ('l * s2, strom * counted) container proof = PureAxiom
  let prop_drevorubec : (drevorubec, den, direct) proportion proof = PureAxiom
  let prop_strom : (strom, den, inverse) proportion proof = PureAxiom

  let ratio_drevorubec : (l2 * 's, l1 * 's, drevorubec) comp_ratio proof =
    PureAxiom

  let theorem : (l2 * s2, den * counted) container proof =
    let strom_more_days : (l1 * s2, den * counted) container proof =
      ApplyCompRatio (p2, (p5 // p3) <-- prop_strom)
    in
    ApplyCompRatio (strom_more_days, ratio_drevorubec --> prop_drevorubec)
end

(* Pure type-only KvadrHranoly (Task 5.1 & 5.2) using nested PureAxiom + combinators *)
module KvadrHranolyPure = struct
  type delka_a and sirka_a and vyska_a
  type maly_delsi_odvesna and prepona and maly_podstava and maly_objem
  type velky_podstava and bok_1 and bok_2 and dve and povrch
  type k_delka and k_obsah and k_objem
  type cm and cm2 and cm3
  type e_delka = k_delka * cm measured
  type e_obsah = k_obsah * cm2 measured
  type e_objem = k_objem * cm3 measured

  let delka : (delka_a, e_delka) container proof = PureAxiom
  let sirka : (sirka_a, e_delka) container proof = PureAxiom
  let vyska : (vyska_a, e_delka) container proof = PureAxiom

  let maly_objem : (maly_objem, e_objem) container proof =
    expr
      (expr
         (PartFromWhole
            (delka, (PureAxiom : (delka_a, maly_delsi_odvesna, k_delka) ratio proof)))
       ++ sirka
      =: (PureAxiom : (maly_podstava, e_obsah) expr_formula proof))
      ++ vyska
    =: (PureAxiom : (maly_objem, e_objem) expr_formula proof)

  let povrch : (povrch, e_obsah) container proof =
    sum
      (prod delka * vyska =: (PureAxiom : (bok_1, e_obsah) product proof))
    + Scale
        ( (expr delka ++ sirka
          =: (PureAxiom : (velky_podstava * 'n, e_obsah) expr_formula proof)),
          (PureAxiom : (velky_podstava * dve, k_obsah) scale_factor proof) )
    + Scale
        ( (prod
             (expr
                (PartFromWhole
                   ( delka,
                     (PureAxiom
                       : (delka_a, maly_delsi_odvesna, k_delka) ratio proof) ))
              ++ sirka
             =: (PureAxiom : (prepona, e_delka) expr_formula proof))
           * vyska
          =: (PureAxiom : (bok_2 * 'n, e_obsah) product proof)),
          (PureAxiom : (bok_2 * dve, k_obsah) scale_factor proof) )
    =: (PureAxiom : (povrch, e_obsah) sum proof)
end

(* Verify EqualAgent, EqualEntity, and their combination *)
module EqualPure = struct
  type agent_a and agent_b
  type kusy and zamek
  type e_kusy = kusy * counted
  type e_zamek = zamek * counted

  let base : (agent_a, e_kusy) container proof = PureAxiom

  let only_agent : (agent_b, e_kusy) container proof =
    EqualAgent (base, PureAxiom)

  let only_entity : (agent_a, e_zamek) container proof =
    EqualEntity (base, PureAxiom)

  let both : (agent_b, e_zamek) container proof =
    EqualEntity (EqualAgent (base, PureAxiom), PureAxiom)
end

let () =
  print_endline "=== PureAxiom WorkersWork ===";
  print_deduction_tree WorkersWorkPure.theorem;
  assert_metrics "WorkersWorkPure" WorkersWorkPure.theorem
    ~expected_depth:4 ~expected_width:6;
  assert_no_prop_info "WorkersWorkPure" WorkersWorkPure.theorem;

  print_endline "=== PureAxiom KvadrHranoly 5.1 & 5.2 ===";
  print_deduction_tree KvadrHranolyPure.maly_objem;
  assert_metrics "KvadrHranolyPure.maly_objem" KvadrHranolyPure.maly_objem
    ~expected_depth:3 ~expected_width:6;
  assert_no_prop_info "KvadrHranolyPure.maly_objem" KvadrHranolyPure.maly_objem;

  print_deduction_tree KvadrHranolyPure.povrch;
  assert_metrics "KvadrHranolyPure.povrch" KvadrHranolyPure.povrch
    ~expected_depth:5 ~expected_width:15;
  assert_no_prop_info "KvadrHranolyPure.povrch" KvadrHranolyPure.povrch;

  assert_metrics "EqualPure.only_agent" EqualPure.only_agent
    ~expected_depth:1 ~expected_width:2;
  assert_metrics "EqualPure.only_entity" EqualPure.only_entity
    ~expected_depth:1 ~expected_width:2;
  assert_metrics "EqualPure.both" EqualPure.both
    ~expected_depth:2 ~expected_width:3;
  assert_no_prop_info "EqualPure.only_agent" EqualPure.only_agent;
  assert_no_prop_info "EqualPure.only_entity" EqualPure.only_entity;
  assert_no_prop_info "EqualPure.both" EqualPure.both;

  print_endline "All PureAxiom tests passed!"
