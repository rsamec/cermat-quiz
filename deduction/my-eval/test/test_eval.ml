open My_deduce.Predicates
open My_deduce.Witness
open My_deduce.Rules
open My_deduce.Rules.Syntax
open My_eval

let assert_verified label ~expected res =
  match res.Eval.status with
  | Eval.Verified -> (
      match res.value with
      | Some v when Float.abs (Stdlib.( -. ) v expected) < 1e-6 -> ()
      | Some v ->
          failwith
            (Printf.sprintf "[%s] Expected %g, got %g" label expected v)
      | None -> failwith (Printf.sprintf "[%s] Missing evaluated value" label))
  | Eval.Failed msg ->
      failwith (Printf.sprintf "[%s] Verification failed: %s" label msg)
  | Eval.Unknown ->
      failwith (Printf.sprintf "[%s] Solver returned UNKNOWN" label)

let assert_failed label res =
  match res.Eval.status with
  | Eval.Failed _ -> ()
  | Eval.Verified ->
      failwith (Printf.sprintf "[%s] Expected failure, but got Verified" label)
  | Eval.Unknown ->
      failwith (Printf.sprintf "[%s] Expected failure, but got Unknown" label)

(* 1. Percent 15.1: 420 is 40% more than last year => 300 *)
module TestPercent15_1 = struct
  type letos and loni and uchazeci

  let letos : (letos, uchazeci * counted) container proof =
    Axiom (PContainer { agent = "letos"; entity = ("uchazečů", Counted) })

  let letos_vs_loni : (letos, loni, uchazeci) comp_ratio proof =
    Axiom
      (PCompRatio { agent_a = "letos"; agent_b = "loni"; kind = "uchazečů" })

  let loni : (loni, uchazeci * counted) container proof =
    ApplyCompRatioInvert (letos, letos_vs_loni)

  let run () =
    let env =
      Env.empty |> Env.bind_int letos 420 |> Env.bind_rat letos_vs_loni 7 5
    in
    let res = Eval.verify ~strict:true ~expected:300.0 env loni in
    print_endline "=== Test 1: Percent 15.1 ===";
    Eval.print_result res;
    assert_verified "Percent15_1" ~expected:300.0 res
end

(* 2. Percent 15.3: 680 adults, men 30% less than women (7 : 10) => 280 men *)
module TestPercent15_3 = struct
  type bazen and muzi and zeny and dospely
  type parts = muzi * (zeny * unit)

  let bazen : (bazen, dospely * counted) container proof =
    Axiom (PContainer { agent = "bazén"; entity = ("dospělý", Counted) })

  let muzi_a_zeny : (bazen, parts, dospely) ratios proof =
    Axiom
      (PRatios
         { whole = "bazén"; parts = "muži" :: "ženy" :: Nil; kind = "dospělý" })

  let muzi : (muzi, dospely * counted) container proof =
    FromRatios
      {
        ratios = muzi_a_zeny;
        known = bazen;
        known_role = Whole;
        target_role = Part Here;
      }

  let run () =
    let env =
      Env.empty |> Env.bind_int bazen 680 |> Env.bind_ratios_int muzi_a_zeny [ 7; 10 ]
    in
    let res = Eval.verify ~strict:true ~expected:280.0 env muzi in
    print_endline "=== Test 2: Percent 15.3 (FromRatios) ===";
    Eval.print_result res;
    assert_verified "Percent15_3" ~expected:280.0 res
end

(* 3. Chicken & Egg: 3 hens, 2 days -> 4 eggs; 6 hens, 5 days -> 20 eggs *)
module TestChickenEgg = struct
  type slepice and den and vejce
  type s1 and s2 and d1 and d2

  let p1 : (s1 * 'd, slepice * counted) container proof =
    Axiom (PContainer { agent = "původně"; entity = ("slepice", Counted) })

  let p2 : ('s * d1, den * counted) container proof =
    Axiom (PContainer { agent = "původně"; entity = ("den", Counted) })

  let p3 : (s1 * d1, vejce * counted) container proof =
    Axiom (PContainer { agent = "původně"; entity = ("vejce", Counted) })

  let p4 : (s2 * 'd, slepice * counted) container proof =
    Axiom (PContainer { agent = "nově"; entity = ("slepice", Counted) })

  let p5 : ('s * d2, den * counted) container proof =
    Axiom
      (PContainer { agent = "nově_delší_období"; entity = ("den", Counted) })

  let prop_hens : (slepice, vejce, direct) proportion proof =
    Axiom (PProportion { k1 = "slepice"; k2 = "vejce"; inverse = false })

  let prop_days : (den, vejce, direct) proportion proof =
    Axiom (PProportion { k1 = "den"; k2 = "vejce"; inverse = false })

  let theorem : (s2 * d2, vejce * counted) container proof =
    let eggs_more_hens = ApplyCompRatio (p3, (p4 // p1) --> prop_hens) in
    ApplyCompRatio (eggs_more_hens, (p5 // p2) --> prop_days)

  let run () =
    let env =
      Env.empty |> Env.bind_int p1 3 |> Env.bind_int p2 2 |> Env.bind_int p3 4
      |> Env.bind_int p4 6 |> Env.bind_int p5 5
    in
    let res = Eval.verify ~strict:true ~expected:20.0 env theorem in
    print_endline "=== Test 3: Chicken & Egg (DirectProportion) ===";
    Eval.print_result res;
    assert_verified "ChickenEgg" ~expected:20.0 res
end

(* 4. Inverse Proportion: 3 machines take 8h; 6 machines take 4h *)
module TestInverseProportion = struct
  type puvodne and nove and stroje and hodiny and u_h

  let a_prev : (puvodne, stroje * counted) container proof =
    Axiom (PContainer { agent = "původně"; entity = ("stroje", Counted) })

  let a_curr : (nove, stroje * counted) container proof =
    Axiom (PContainer { agent = "nově"; entity = ("stroje", Counted) })

  let b_prev : (puvodne, hodiny * u_h measured) container proof =
    Axiom (PContainer { agent = "původně"; entity = ("hodiny", Measured "h") })

  let prop : (stroje, hodiny, inverse) proportion proof =
    Axiom (PProportion { k1 = "stroje"; k2 = "hodiny"; inverse = true })

  let theorem : (nove, hodiny * u_h measured) container proof =
    ApplyCompRatio (b_prev, (a_curr // a_prev) <-- prop)

  let run () =
    let env =
      Env.empty |> Env.bind_int a_prev 3 |> Env.bind_int a_curr 6
      |> Env.bind_int b_prev 8
    in
    let res = Eval.verify ~strict:true ~expected:4.0 env theorem in
    print_endline "=== Test 4: Inverse Proportion ===";
    Eval.print_result res;
    assert_verified "InverseProportion" ~expected:4.0 res
end

(* 5. Quota with remainder: 17 items into groups of 5 -> 3 groups, remainder 2 *)
module TestQuota = struct
  type zasoba and balik and prkno

  let total : (zasoba, prkno * counted) container proof =
    Axiom (PContainer { agent = "zásoba"; entity = ("prkno", Counted) })

  let group_size : (balik, prkno * counted) container proof =
    Axiom (PContainer { agent = "balík"; entity = ("prkno", Counted) })

  let q : (zasoba, balik, balik * counted, prkno * counted) quota proof =
    DeriveQuota (total, group_size)

  let count_p = QuotaGroupCount q
  let rem_p = QuotaRemainder q

  let run () =
    let env =
      Env.empty |> Env.bind_int total 17 |> Env.bind_int group_size 5
    in
    let res_count = Eval.verify ~strict:true ~expected:3.0 env count_p in
    let res_rem = Eval.verify ~strict:true ~expected:2.0 env rem_p in
    print_endline "=== Test 5: Quota (Count=3, Remainder=2) ===";
    Eval.print_result res_count;
    Eval.print_result res_rem;
    assert_verified "QuotaCount" ~expected:3.0 res_count;
    assert_verified "QuotaRem" ~expected:2.0 res_rem
end

(* 6. Kvadr & Hranoly Task 5.1: EvalExpr -> volume = 240 cm3 *)
module TestEvalExpr = struct
  type delka_a and sirka_a and vyska_a and maly_delsi and maly_podstava and maly_objem
  type k_delka and k_obsah and k_objem and cm and cm2 and cm3

  let delka : (delka_a, k_delka * cm measured) container proof =
    Axiom (PContainer { agent = "délka"; entity = ("délka", Measured "cm") })

  let sirka : (sirka_a, k_delka * cm measured) container proof =
    Axiom (PContainer { agent = "šířka"; entity = ("délka", Measured "cm") })

  let vyska : (vyska_a, k_delka * cm measured) container proof =
    Axiom (PContainer { agent = "výška"; entity = ("délka", Measured "cm") })

  let half_ratio : (delka_a, maly_delsi, k_delka) ratio proof =
    Axiom (PRatio { whole = "délka"; part = "odvěsna"; kind = "délka" })

  let maly_delsi_p = PartFromWhole (delka, half_ratio)

  let tri_expr : (maly_podstava, k_obsah * cm2 measured) expr_formula proof =
    Axiom
      (PExprFormula
         {
           target = "podstava";
           entity = ("obsah", Measured "cm2");
           formula = Triangle_S;
         })

  let maly_podstava_p = expr maly_delsi_p ++ sirka =: tri_expr

  let vol_expr : (maly_objem, k_objem * cm3 measured) expr_formula proof =
    Axiom
      (PExprFormula
         {
           target = "objem";
           entity = ("objem", Measured "cm3");
           formula = BaseArea_V;
         })

  let maly_objem_p = expr maly_podstava_p ++ vyska =: vol_expr

  let run () =
    let env =
      Env.empty |> Env.bind_int delka 16 |> Env.bind_rat half_ratio 1 2
      |> Env.bind_int sirka 6 |> Env.bind_int vyska 10
    in
    let res = Eval.verify ~strict:true ~expected:240.0 env maly_objem_p in
    print_endline "=== Test 6: EvalExpr (Prism Volume = 240) ===";
    Eval.print_result res;
    assert_verified "EvalExpr" ~expected:240.0 res
end

(* 7. Unit conversion & Rounding: 1.5 m -> 150 cm, and Ceil(7/4) -> 2 *)
module TestUnitAndRound = struct
  type a and k_len and m_u and cm_u and k_cnt

  let len_m : (a, k_len * m_u measured) container proof =
    Axiom (PContainer { agent = "tyč"; entity = ("délka", Measured "m") })

  let conv : (m_u, cm_u) unit_conv proof =
    Axiom (PUnitConv { from_unit = "m"; to_unit = "cm" })

  let len_cm = ConvertUnit (len_m, conv)

  let raw_val : (a, k_cnt * counted) container proof =
    Axiom (PContainer { agent = "desky"; entity = ("deska", Counted) })

  let rspec : round_spec proof = Axiom (PRoundSpec { agent = "desky" })
  let rounded = Round (raw_val, rspec)

  let run () =
    let env =
      Env.empty |> Env.bind_real len_m 1.5 |> Env.bind_rat raw_val 7 4
      |> Env.bind_round rspec Env.Ceil
    in
    let res_cm = Eval.verify ~strict:true ~expected:150.0 env len_cm in
    let res_rnd = Eval.verify ~strict:true ~expected:2.0 env rounded in
    print_endline "=== Test 7: UnitConv (150) & Round Ceil(7/4)=2 ===";
    Eval.print_result res_cm;
    Eval.print_result res_rnd;
    assert_verified "UnitConv" ~expected:150.0 res_cm;
    assert_verified "RoundCeil" ~expected:2.0 res_rnd
end

(* 8. GCD & LCD: gcd(12, 18) = 6, lcd(12, 18) = 36 *)
module TestGcdLcd = struct
  type a and b and w and k

  let pa : (a, k * counted) container proof =
    Axiom (PContainer { agent = "a"; entity = ("číslo", Counted) })

  let pb : (b, k * counted) container proof =
    Axiom (PContainer { agent = "b"; entity = ("číslo", Counted) })

  let gcd_spec : (w, k * counted) gcd proof =
    Axiom (PGcd { whole = "gcd"; entity = ("číslo", Counted) })

  let lcd_spec : (w, k * counted) lcd proof =
    Axiom (PLcd { whole = "lcd"; entity = ("číslo", Counted) })

  let g = gcd pa + pb =: gcd_spec
  let l = lcd pa + pb =: lcd_spec

  let run () =
    let env = Env.empty |> Env.bind_int pa 12 |> Env.bind_int pb 18 in
    let res_g = Eval.verify ~strict:true ~expected:6.0 env g in
    let res_l = Eval.verify ~strict:true ~expected:36.0 env l in
    print_endline "=== Test 8: GCD(12,18)=6 & LCD(12,18)=36 ===";
    Eval.print_result res_g;
    Eval.print_result res_l;
    assert_verified "GCD" ~expected:6.0 res_g;
    assert_verified "LCD" ~expected:36.0 res_l
end

(* 9. Negative tests: division by zero & wrong expected value *)
module TestFailures = struct
  type a and b and k

  let pa : (a, k * counted) container proof =
    Axiom (PContainer { agent = "a"; entity = ("k", Counted) })

  let r : (a, b, k) comp_ratio proof =
    Axiom (PCompRatio { agent_a = "a"; agent_b = "b"; kind = "k" })

  let pb = ApplyCompRatioInvert (pa, r)

  let run () =
    let env_div0 = Env.empty |> Env.bind_int pa 10 |> Env.bind_int r 0 in
    let res_div0 = Eval.eval env_div0 pb in
    print_endline "=== Test 9: Negative Tests (Div0 & Wrong Expected) ===";
    Eval.print_result res_div0;
    assert_failed "Div0" res_div0;

    let env_ok = Env.empty |> Env.bind_int pa 10 |> Env.bind_int r 2 in
    let res_wrong = Eval.verify ~expected:999.0 env_ok pb in
    assert_failed "WrongExpected" res_wrong
end

(* 10. PartFromCompAndRatio: (růže - statice = 12, růže / statice = 3) => statice = 6 *)
module TestCompAndRatio = struct
  type ruze and statice and k_kvetina

  let diff_rs : (ruze, statice, k_kvetina * counted) comp proof =
    Axiom
      (PComp { agent_a = "růže"; agent_b = "statice"; entity = ("květiny", Counted) })

  let ratio_rs : (ruze, statice, k_kvetina) comp_ratio proof =
    Axiom (PCompRatio { agent_a = "růže"; agent_b = "statice"; kind = "květiny" })

  let statice_p = PartFromCompAndRatio (diff_rs, ratio_rs)

  let run () =
    let env =
      Env.empty |> Env.bind_int diff_rs 12 |> Env.bind_int ratio_rs 3
    in
    let res = Eval.verify ~strict:true ~expected:6.0 env statice_p in
    print_endline "=== Test 10: PartFromCompAndRatio (statice = 6) ===";
    Eval.print_result res;
    assert_verified "PartFromCompAndRatio" ~expected:6.0 res
end

let () =
  TestPercent15_1.run ();
  TestPercent15_3.run ();
  TestChickenEgg.run ();
  TestInverseProportion.run ();
  TestQuota.run ();
  TestEvalExpr.run ();
  TestUnitAndRound.run ();
  TestGcdLcd.run ();
  TestFailures.run ();
  TestCompAndRatio.run ();
  print_endline "All my-eval (smtml + Alt-Ergo) tests passed!"
