open Deduction.Predicates
open Deduction.Witness
open Deduction.Rules
open Deduction.Rules.Syntax
open Deduction.Analyzer

let assert_prop_str label proof expected =
  let actual = format_conclusion proof in
  if actual <> expected then
    failwith
      (Printf.sprintf "[%s] Expected conclusion %S, got %S" label expected actual)

let assert_metrics label proof ~expected_depth ~expected_width =
  let d = depth proof in
  let w = width proof in
  if d <> expected_depth || w <> expected_width then
    failwith
      (Printf.sprintf
         "[%s] Expected (depth=%d, width=%d), got (depth=%d, width=%d)"
         label expected_depth expected_width d w)

(* 1. Příklad - slepičí hádanka (src/math/slepice.ts) *)
module ChickenEgg = struct
  type slepice and den and vejce

  (* Dimenze stavu: slepice (s1 -> s2) a dny (d1 -> d2) *)
  type s1 and s2
  type d1 and d2

  let p1 : (s1 * 'd, slepice * counted) container proof =
    Axiom (PContainer { agent = "původně sneseno"; entity = ("slepice", Counted) })

  let p2 : ('s * d1, den * counted) container proof =
    Axiom (PContainer { agent = "původně sneseno"; entity = ("den", Counted) })

  let p3 : (s1 * d1, vejce * counted) container proof =
    Axiom (PContainer { agent = "původně sneseno"; entity = ("vejce", Counted) })

  let p4 : (s2 * 'd, slepice * counted) container proof =
    Axiom (PContainer { agent = "nově sneseno"; entity = ("slepice", Counted) })

  let p5 : ('s * d2, den * counted) container proof =
    Axiom
      (PContainer
         { agent = "nově sneseno delší období"; entity = ("den", Counted) })

  let prop_hens : (slepice, vejce, direct) proportion proof =
    Axiom (PProportion { k1 = "slepice"; k2 = "vejce"; inverse = false })

  let prop_days : (den, vejce, direct) proportion proof =
    Axiom (PProportion { k1 = "den"; k2 = "vejce"; inverse = false })

  let theorem : (s2 * d2, vejce * counted) container proof =
    let eggs_more_hens : (s2 * d1, vejce * counted) container proof =
      ApplyCompRatio (p3, (p4 // p1) --> prop_hens)
    in
    ApplyCompRatio (eggs_more_hens, (p5 // p2) --> prop_days)

  let run () =
    print_endline "=== 1. Slepičí hádanka ===";
    print_deduction_tree theorem;
    assert_prop_str "ChickenEgg" theorem "C(nově sneseno delší období, vejce)";
    assert_metrics "ChickenEgg" theorem ~expected_depth:4 ~expected_width:7
end

(* 2. Procenta (src/math/percent/{part,base,percentage}.ts)
   Entity sdružuje (kind, unit_slot): DeriveRatio na (peníze, % measured)
   vytváří bezrozměrný poměr (peníze), který PartFromWhole / WholeFromPart
   aplikují na (peníze, Kč measured). *)
module Percent = struct
  type vypujceno and urok and penize and kc and pct
  type e_pct = penize * pct measured
  type e_kc = penize * kc measured

  let vypujceno_pct : (vypujceno, e_pct) container proof =
    Axiom (PContainer { agent = "vypůjčeno"; entity = ("peníze", Measured "%") })

  let urok_pct : (urok, e_pct) container proof =
    Axiom (PContainer { agent = "úrok"; entity = ("peníze", Measured "%") })

  let vypujceno_kc : (vypujceno, e_kc) container proof =
    Axiom (PContainer { agent = "vypůjčeno"; entity = ("peníze", Measured "Kč") })

  let urok_kc : (urok, e_kc) container proof =
    Axiom (PContainer { agent = "úrok"; entity = ("peníze", Measured "Kč") })

  (* Výpočet procentní části *)
  let part_theorem : (urok, e_kc) container proof =
    let r = DeriveRatio (vypujceno_pct, urok_pct) in
    PartFromWhole (vypujceno_kc, r)

  (* Výpočet základu *)
  let base_theorem : (vypujceno, e_kc) container proof =
    let r = DeriveRatio (vypujceno_pct, urok_pct) in
    WholeFromPart (urok_kc, r)

  (* Výpočet procent *)
  let pct_theorem : (vypujceno, urok, penize) ratio proof =
    DeriveRatio (vypujceno_kc, urok_kc)

  let run () =
    print_endline "=== 2. Procenta ===";
    print_deduction_tree part_theorem;
    assert_prop_str "Percent.part" part_theorem "C(úrok, peníze [Kč])";
    assert_metrics "Percent.part" part_theorem ~expected_depth:2 ~expected_width:3;
    assert_prop_str "Percent.base" base_theorem "C(vypůjčeno, peníze [Kč])";
    assert_metrics "Percent.base" base_theorem ~expected_depth:2 ~expected_width:3;
    assert_prop_str "Percent.percentage" pct_theorem
      "RATIO(úrok / vypůjčeno, peníze)";
    assert_metrics "Percent.percentage" pct_theorem
      ~expected_depth:1 ~expected_width:2
end

(* 3. Úměrnosti (src/math/proportion/{proportion,proportion-inverse,proportion-combined}.ts) *)
module Proportionality = struct
  type puvodne and nove and rozsirena
  type stroje and vyrobky and hodiny and pracovnici and u_h
  type e_stroje = stroje * counted
  type e_vyrobky = vyrobky * counted
  type e_pracovnici = pracovnici * counted
  type e_hodiny = hodiny * u_h measured

  let direct_theorem : (nove, e_vyrobky) container proof =
    let a_prev : (puvodne, e_stroje) container proof =
      Axiom
        (PContainer { agent = "vyrobeno původně"; entity = ("stroje", Counted) })
    in
    let a_curr : (nove, e_stroje) container proof =
      Axiom (PContainer { agent = "vyrobeno nově"; entity = ("stroje", Counted) })
    in
    let b_prev : (puvodne, e_vyrobky) container proof =
      Axiom
        (PContainer
           { agent = "vyrobeno původně"; entity = ("výrobky", Counted) })
    in
    let prop : (stroje, vyrobky, direct) proportion proof =
      Axiom (PProportion { k1 = "stroje"; k2 = "výrobky"; inverse = false })
    in
    ApplyCompRatio (b_prev, (a_curr // a_prev) --> prop)

  let inverse_theorem : (nove, e_hodiny) container proof =
    let a_prev : (puvodne, e_stroje) container proof =
      Axiom
        (PContainer { agent = "práce původně"; entity = ("stroje", Counted) })
    in
    let a_curr : (nove, e_stroje) container proof =
      Axiom (PContainer { agent = "práce nově"; entity = ("stroje", Counted) })
    in
    let b_prev : (puvodne, e_hodiny) container proof =
      Axiom
        (PContainer { agent = "práce původně"; entity = ("hodiny", Measured "h") })
    in
    let prop : (stroje, hodiny, inverse) proportion proof =
      Axiom (PProportion { k1 = "stroje"; k2 = "hodiny"; inverse = true })
    in
    ApplyCompRatio (b_prev, (a_curr // a_prev) <-- prop)

  let combined_theorem : (rozsirena, e_hodiny) container proof =
    let a_prev : (puvodne, e_pracovnici) container proof =
      Axiom
        (PContainer
           { agent = "původní zakázka"; entity = ("pracovníci", Counted) })
    in
    let a_curr : (nove, e_pracovnici) container proof =
      Axiom
        (PContainer { agent = "nová zakázka"; entity = ("pracovníci", Counted) })
    in
    let b_prev : (puvodne, e_hodiny) container proof =
      Axiom
        (PContainer { agent = "původní zakázka"; entity = ("hodiny", Measured "h") })
    in
    let c1 : (nove, e_vyrobky) container proof =
      Axiom (PContainer { agent = "nová zakázka"; entity = ("výrobky", Counted) })
    in
    let c2 : (rozsirena, e_vyrobky) container proof =
      Axiom
        (PContainer
           { agent = "rozšířená nová zakázka"; entity = ("výrobky", Counted) })
    in
    let prop_workers : (pracovnici, hodiny, inverse) proportion proof =
      Axiom (PProportion { k1 = "pracovníci"; k2 = "hodiny"; inverse = true })
    in
    let prop_goods : (vyrobky, hodiny, direct) proportion proof =
      Axiom (PProportion { k1 = "výrobky"; k2 = "hodiny"; inverse = false })
    in
    let after_workers =
      ApplyCompRatio (b_prev, (a_curr // a_prev) <-- prop_workers)
    in
    ApplyCompRatio (after_workers, (c2 // c1) --> prop_goods)

  let run () =
    print_endline "=== 3. Úměrnosti (kombinovaná) ===";
    print_deduction_tree combined_theorem;
    assert_prop_str "Proportionality.direct" direct_theorem
      "C(vyrobeno nově, výrobky)";
    assert_metrics "Proportionality.direct" direct_theorem
      ~expected_depth:3 ~expected_width:4;
    assert_prop_str "Proportionality.inverse" inverse_theorem
      "C(práce původně, hodiny [h])";
    assert_metrics "Proportionality.inverse" inverse_theorem
      ~expected_depth:3 ~expected_width:4;
    assert_prop_str "Proportionality.combined" combined_theorem
      "C(rozšířená nová zakázka, hodiny [h])";
    assert_metrics "Proportionality.combined" combined_theorem
      ~expected_depth:4 ~expected_width:7
end

(* 4. Porovnávání (src/math/comp/comp.ts) *)
module Compare = struct
  type vyrobek_a and vyrobek_b and vyrobek_c and celkem and cena and kc
  type e_cena = cena * kc measured

  let whole : (celkem, e_cena) container proof =
    Axiom (PContainer { agent = "celkem"; entity = ("cena", Measured "Kč") })

  let part_a : (vyrobek_a, e_cena) container proof =
    Axiom (PContainer { agent = "výrobek A"; entity = ("cena", Measured "Kč") })

  let part_b : (vyrobek_b, e_cena) container proof =
    Axiom (PContainer { agent = "výrobek B"; entity = ("cena", Measured "Kč") })

  let ratio_a : (celkem, vyrobek_a, cena) ratio proof =
    Axiom (PRatio { whole = "celkem"; part = "výrobek A"; kind = "cena" })

  let comp_rest_b : (celkem, vyrobek_a, vyrobek_b, cena) complement proof =
    Axiom
      (PComplement
         {
           whole = "celkem";
           part = "výrobek A";
           comp = "výrobek B";
           kind = "cena";
         })

  let comp_ab_abs : (vyrobek_a, vyrobek_b, e_cena) comp proof =
    Axiom
      (PComp
         {
           agent_a = "výrobek A";
           agent_b = "výrobek B";
           entity = ("cena", Measured "Kč");
         })

  let ratio_ab : (vyrobek_a, vyrobek_b, cena) comp_ratio proof =
    Axiom
      (PCompRatio
         { agent_a = "výrobek A"; agent_b = "výrobek B"; kind = "cena" })

  let ratio_ba : (vyrobek_b, vyrobek_a, cena) comp_ratio proof =
    Axiom
      (PCompRatio
         { agent_a = "výrobek B"; agent_b = "výrobek A"; kind = "cena" })

  let ratio_bc : (vyrobek_b, vyrobek_c, cena) comp_ratio proof =
    Axiom
      (PCompRatio
         { agent_a = "výrobek B"; agent_b = "výrobek C"; kind = "cena" })

  let ratio_cb : (vyrobek_c, vyrobek_b, cena) comp_ratio proof =
    Axiom
      (PCompRatio
         { agent_a = "výrobek C"; agent_b = "výrobek B"; kind = "cena" })

  let part_eq_b : (vyrobek_b, e_cena) container proof =
    let diff_cont : (vyrobek_a, e_cena) container proof =
      Axiom
        (PContainer { agent = "rozdíl A-B"; entity = ("cena", Measured "Kč") })
    in
    let diff_spec : (celkem, vyrobek_a, vyrobek_b * vyrobek_b, e_cena) comp_diff proof =
      Axiom
        (PCompDiff
           {
             minuend = "celkem";
             subtrahend = "rozdíl A-B";
             diff = "2 × výrobek B";
             entity = ("cena", Measured "Kč");
           })
    in
    let two_b : (vyrobek_b * vyrobek_b, e_cena) container proof =
      DeriveCompDiff (whole, diff_cont, diff_spec)
    in
    let equal_parts :
        (vyrobek_b * vyrobek_b, vyrobek_b * (vyrobek_b * unit), cena) ratios proof =
      Axiom
        (PRatios
           {
             whole = "2 × výrobek B";
             parts = "výrobek B" :: "výrobek B (2)" :: Nil;
             kind = "cena";
           })
    in
    FromRatios
      {
        ratios = equal_parts;
        known = two_b;
        known_role = Whole;
        target_role = Part Here;
      }

  let part_b_from_whole : (vyrobek_b, e_cena) container proof =
    PartFromWhole (whole, DeriveComplement (ratio_a, comp_rest_b))

  let chain_1 : (vyrobek_c, e_cena) container proof =
    let b = ApplyCompRatioInvert (part_a, ratio_ab) in
    ApplyCompRatioInvert (b, ratio_bc)

  let chain_2 : (vyrobek_c, e_cena) container proof =
    let b = ApplyCompRatioInvert (part_a, ratio_ab) in
    ApplyCompRatio (b, ratio_cb)

  let chain_3 : (vyrobek_c, e_cena) container proof =
    let b = ApplyCompRatio (part_a, ratio_ba) in
    ApplyCompRatioInvert (b, ratio_bc)

  let chain_4 : (vyrobek_c, e_cena) container proof =
    let b = ApplyCompRatio (part_a, ratio_ba) in
    ApplyCompRatio (b, ratio_cb)

  let run () =
    assert_prop_str "Compare.part_eq" part_eq_b "C(výrobek B, cena [Kč])";
    assert_prop_str "Compare.part_to_whole" part_b_from_whole
      "C(výrobek B, cena [Kč])";
    assert_metrics "Compare.part_to_whole" part_b_from_whole
      ~expected_depth:2 ~expected_width:3;
    assert_prop_str "Compare.abs_apply" (ApplyComp (part_b, comp_ab_abs))
      "C(výrobek A, cena [Kč])";
    assert_prop_str "Compare.abs_invert"
      (ApplyCompInvert (part_a, comp_ab_abs))
      "C(výrobek B, cena [Kč])";
    assert_prop_str "Compare.chain_1" chain_1 "C(výrobek C, cena [Kč])";
    assert_prop_str "Compare.chain_2" chain_2 "C(výrobek C, cena [Kč])";
    assert_prop_str "Compare.chain_3" chain_3 "C(výrobek C, cena [Kč])";
    assert_prop_str "Compare.chain_4" chain_4 "C(výrobek C, cena [Kč])";
    assert_metrics "Compare.chain_4" chain_4 ~expected_depth:2 ~expected_width:3
end

(* 5. Měřítko (src/math/scale/measuring-scale.ts) *)
module MeasuringScale = struct
  type vzdalenost
  type skutecnost and plan
  type km and cm
  type e_skutecnost_km = skutecnost * km measured
  type e_skutecnost_cm = skutecnost * cm measured
  type e_plan_cm = plan * cm measured

  let reality_km : (vzdalenost, e_skutecnost_km) container proof =
    Axiom
      (PContainer
         { agent = "vzdálenost"; entity = ("skutečnost", Measured "km") })

  let plan_cm : (vzdalenost, e_plan_cm) container proof =
    Axiom
      (PContainer { agent = "vzdálenost"; entity = ("plán", Measured "cm") })

  let km_to_cm : (km, cm) unit_conv proof =
    Axiom (PUnitConv { from_unit = "km"; to_unit = "cm" })

  let cm_to_km : (cm, km) unit_conv proof =
    Axiom (PUnitConv { from_unit = "cm"; to_unit = "km" })

  let scale_rate : (vzdalenost, e_skutecnost_cm, e_plan_cm) rate proof =
    DeriveRate (ConvertUnit (reality_km, km_to_cm), plan_cm)

  let reality_from_map : (vzdalenost, e_skutecnost_km) container proof =
    let plan_new : (vzdalenost, e_plan_cm) container proof =
      Axiom
        (PContainer { agent = "vzdálenost"; entity = ("plán", Measured "cm") })
    in
    ConvertUnit (ApplyRate (plan_new, scale_rate), cm_to_km)

  let map_from_reality : (vzdalenost, e_plan_cm) container proof =
    let reality_new_km : (vzdalenost, e_skutecnost_km) container proof =
      Axiom
        (PContainer
           { agent = "vzdálenost"; entity = ("skutečnost", Measured "km") })
    in
    ApplyRateInvert (ConvertUnit (reality_new_km, km_to_cm), scale_rate)

  let run () =
    assert_prop_str "Scale.rate" scale_rate
      "RATE(vzdálenost: skutečnost [cm] / plán [cm])";
    assert_metrics "Scale.rate" scale_rate ~expected_depth:2 ~expected_width:3;
    assert_prop_str "Scale.reality_from_map" reality_from_map
      "C(vzdálenost, skutečnost [km])";
    assert_metrics "Scale.reality_from_map" reality_from_map
      ~expected_depth:4 ~expected_width:5;
    assert_prop_str "Scale.map_from_reality" map_from_reality
      "C(vzdálenost, plán [cm])";
    assert_metrics "Scale.map_from_reality" map_from_reality
      ~expected_depth:3 ~expected_width:5
end

(* 6. Tělesa (src/math/shapes/{rectangle,cylinder,prism}.ts) *)
module Shapes = struct
  module Cuboid = struct
    type sirka and delka and vyska
    type obsah_podstavy and bocni_stena and predni_stena and obsah_plaste and objem
    type k_delka and k_obsah and k_objem
    type cm and cm2 and cm3
    type e_delka = k_delka * cm measured
    type e_obsah = k_obsah * cm2 measured
    type e_objem = k_objem * cm3 measured

    let width : (sirka, e_delka) container proof =
      Axiom (PContainer { agent = "šířka"; entity = ("délka", Measured "cm") })

    let length : (delka, e_delka) container proof =
      Axiom (PContainer { agent = "délka"; entity = ("délka", Measured "cm") })

    let height : (vyska, e_delka) container proof =
      Axiom (PContainer { agent = "výška"; entity = ("délka", Measured "cm") })

    let base_area : (obsah_podstavy, e_obsah) container proof =
      let spec : (obsah_podstavy, e_obsah) product proof =
        Axiom
          (PProduct
             { whole = "obsah podstavy"; entity = ("obsah", Measured "cm2") })
      in
      prod length * width =: spec

    let volume : (objem, e_objem) container proof =
      let spec : (objem, e_objem) product proof =
        Axiom (PProduct { whole = "objem"; entity = ("objem", Measured "cm3") })
      in
      prod length * width * height =: spec

    let surface_area : (obsah_plaste, e_obsah) container proof =
      let side_area : (bocni_stena, e_obsah) container proof =
        let spec : (bocni_stena, e_obsah) product proof =
          Axiom
            (PProduct
               { whole = "boční stěna"; entity = ("obsah", Measured "cm2") })
        in
        prod width * height =: spec
      in
      let front_area : (predni_stena, e_obsah) container proof =
        let spec : (predni_stena, e_obsah) product proof =
          Axiom
            (PProduct
               { whole = "přední stěna"; entity = ("obsah", Measured "cm2") })
        in
        prod length * height =: spec
      in
      let two_base : (obsah_podstavy, e_obsah) container proof =
        Scale
          ( base_area,
            Axiom
              (PScaleFactor { agent = "spodní a horní stěna"; kind = "obsah" })
          )
      in
      let two_side : (bocni_stena, e_obsah) container proof =
        Scale
          ( side_area,
            Axiom (PScaleFactor { agent = "obě boční stěny"; kind = "obsah" })
          )
      in
      let two_front : (predni_stena, e_obsah) container proof =
        Scale
          ( front_area,
            Axiom
              (PScaleFactor { agent = "přední a zadní stěna"; kind = "obsah" })
          )
      in
      let sum_spec : (obsah_plaste, e_obsah) sum proof =
        Axiom
          (PSum { whole = "obsah pláště"; entity = ("obsah", Measured "cm2") })
      in
      sum two_base + two_side + two_front =: sum_spec

    let run () =
      assert_prop_str "Cuboid.base" base_area "C(obsah podstavy, obsah [cm2])";
      assert_prop_str "Cuboid.volume" volume "C(objem, objem [cm3])";
      assert_prop_str "Cuboid.surface" surface_area
        "C(obsah pláště, obsah [cm2])";
      assert_metrics "Cuboid.surface" surface_area
        ~expected_depth:3 ~expected_width:13
  end

  module Cylinder = struct
    type polomer and vyska and obsah and objem and povrch
    type k_delka and k_obsah and k_objem
    type cm and cm2 and cm3
    type e_delka = k_delka * cm measured
    type e_obsah = k_obsah * cm2 measured
    type e_objem = k_objem * cm3 measured

    let radius : (polomer, e_delka) container proof =
      Axiom (PContainer { agent = "poloměr"; entity = ("délka", Measured "cm") })

    let height : (vyska, e_delka) container proof =
      Axiom (PContainer { agent = "výška"; entity = ("délka", Measured "cm") })

    let base_area : (obsah, e_obsah) container proof =
      let area_expr : (obsah, e_obsah) expr_formula proof =
        Axiom
          (PExprFormula
             {
               target = "obsah";
               entity = ("obsah", Measured "cm2");
               formula = Circle_S;
             })
      in
      expr radius =: area_expr

    let volume : (objem, e_objem) container proof =
      let vol_expr : (objem, e_objem) expr_formula proof =
        Axiom
          (PExprFormula
             {
               target = "objem";
               entity = ("objem", Measured "cm3");
               formula = Cylinder_V;
             })
      in
      expr radius ++ height =: vol_expr

    let surface_area : (povrch, e_obsah) container proof =
      let area_expr : (povrch, e_obsah) expr_formula proof =
        Axiom
          (PExprFormula
             {
               target = "povrch";
               entity = ("obsah", Measured "cm2");
               formula = Cylinder_S;
             })
      in
      expr radius ++ height =: area_expr

    let run () =
      assert_prop_str "Cylinder.base" base_area "C(obsah, obsah [cm2])";
      assert_prop_str "Cylinder.volume" volume "C(objem, objem [cm3])";
      assert_prop_str "Cylinder.surface" surface_area "C(povrch, obsah [cm2])"
  end

  module TriangularPrism = struct
    type strana_a and strana_b and strana_c and vyska_a and vyska
    type obsah_obdelnik and obsah_trojuhelnik and obvod_podstavy and bocni_plast
    type objem and obsah_plaste
    type k_delka and k_obsah and k_objem
    type cm and cm2 and cm3
    type e_delka = k_delka * cm measured
    type e_obsah = k_obsah * cm2 measured
    type e_objem = k_objem * cm3 measured

    let a : (strana_a, e_delka) container proof =
      Axiom
        (PContainer { agent = "strana a"; entity = ("délka", Measured "cm") })

    let b : (strana_b, e_delka) container proof =
      Axiom
        (PContainer { agent = "strana b"; entity = ("délka", Measured "cm") })

    let c : (strana_c, e_delka) container proof =
      Axiom
        (PContainer { agent = "strana c"; entity = ("délka", Measured "cm") })

    let a_height : (vyska_a, e_delka) container proof =
      Axiom
        (PContainer
           { agent = "výška ke straně a"; entity = ("délka", Measured "cm") })

    let height : (vyska, e_delka) container proof =
      Axiom
        (PContainer
           { agent = "výška hranolu"; entity = ("délka", Measured "cm") })

    let base_area : (obsah_trojuhelnik, e_obsah) container proof =
      let rect_spec : (obsah_obdelnik, e_obsah) product proof =
        Axiom
          (PProduct
             { whole = "obsah obdélník"; entity = ("obsah", Measured "cm2") })
      in
      let rect_area =
        prod a * a_height =: rect_spec
      in
      let half_ratio :
          (obsah_obdelnik, obsah_trojuhelnik, k_obsah) comp_ratio proof =
        Axiom
          (PCompRatio
             {
               agent_a = "obsah obdélník";
               agent_b = "obsah trojúhelník";
               kind = "obsah";
             })
      in
      ApplyCompRatioInvert (rect_area, half_ratio)

    let perimeter : (obvod_podstavy, e_delka) container proof =
      let sum_spec : (obvod_podstavy, e_delka) sum proof =
        Axiom
          (PSum
             { whole = "obvod podstavy"; entity = ("délka", Measured "cm") })
      in
      sum a + b + c =: sum_spec

    let volume : (objem, e_objem) container proof =
      let vol_spec : (objem, e_objem) product proof =
        Axiom
          (PProduct
             { whole = "objem hranolu"; entity = ("objem", Measured "cm3") })
      in
      prod base_area * height =: vol_spec

    let surface_area : (obsah_plaste, e_obsah) container proof =
      let two_bases : (obsah_trojuhelnik, e_obsah) container proof =
        Scale
          ( base_area,
            Axiom
              (PScaleFactor { agent = "spodní a horní stěna"; kind = "obsah" })
          )
      in
      let lateral : (bocni_plast, e_obsah) container proof =
        let lat_spec : (bocni_plast, e_obsah) product proof =
          Axiom
            (PProduct
               {
                 whole = "obsah bočního pláště";
                 entity = ("obsah", Measured "cm2");
               })
        in
        prod perimeter * height =: lat_spec
      in
      let sum_spec : (obsah_plaste, e_obsah) sum proof =
        Axiom
          (PSum { whole = "obsah pláště"; entity = ("obsah", Measured "cm2") })
      in
      sum two_bases + lateral =: sum_spec

    let run () =
      assert_prop_str "Prism.base" base_area "C(obsah trojúhelník, obsah [cm2])";
      assert_prop_str "Prism.perimeter" perimeter
        "C(obvod podstavy, délka [cm])";
      assert_prop_str "Prism.volume" volume "C(objem hranolu, objem [cm3])";
      assert_prop_str "Prism.surface" surface_area
        "C(obsah pláště, obsah [cm2])"
  end

  let run () =
    Cuboid.run ();
    Cylinder.run ();
    TriangularPrism.run ()
end

(* 7. Kytice (src/math/M9I-2025/kytice.ts a cermatdata.cz/math-deduction) *)
module Kytice = struct
  type kytice and chryzantema and ruze and statice
  type rozdil_r_s and pomer_r_s
  type k_kvetina and k_cena and u_kc
  type e_kvetina = k_kvetina * counted
  type e_cena = k_cena * u_kc measured

  let rozdil_ruze_statice : (ruze, statice, e_kvetina) comp proof =
    Axiom
      (PComp
         {
           agent_a = "růže";
           agent_b = "statice";
           entity = ("květiny", Counted);
         })

  let ch_x_s : (kytice, chryzantema * (statice * unit), k_kvetina) ratios proof =
    Axiom
      (PRatios
         {
           whole = "kytice";
           parts = "chryzantéma" :: "statice" :: Nil;
           kind = "květiny";
         })

  let ruze_rate : (ruze, e_cena, e_kvetina) rate proof =
    Axiom
      (PRate
         {
           agent = "růže";
           entity = ("cena", Measured "Kč");
           base_entity = ("květiny", Counted);
         })

  let chryzantema_rate : (chryzantema, e_cena, e_kvetina) rate proof =
    Axiom
      (PRate
         {
           agent = "chryzantéma";
           entity = ("cena", Measured "Kč");
           base_entity = ("květiny", Counted);
         })

  let statice_rate : (statice, e_cena, e_kvetina) rate proof =
    Axiom
      (PRate
         {
           agent = "statice";
           entity = ("cena", Measured "Kč");
           base_entity = ("květiny", Counted);
         })

  let statice_count : (statice, e_kvetina) container proof =
    let pomer_ruze_statice : (ruze, statice, k_kvetina) comp_ratio proof =
      Axiom
        (PCompRatio
           { agent_a = "růže"; agent_b = "statice"; kind = "květiny" })
    in
    PartFromCompAndRatio (rozdil_ruze_statice, pomer_ruze_statice)

  let chryzantema_count : (chryzantema, e_kvetina) container proof =
    FromRatios
      {
        ratios = ch_x_s;
        known = statice_count;
        known_role = Part (Next Here);
        target_role = Part Here;
      }

  let ruze_count : (ruze, e_kvetina) container proof =
    ApplyComp (statice_count, rozdil_ruze_statice)

  let theorem : (kytice, e_cena) container proof =
    let cena_ruze = ApplyRate (ruze_count, ruze_rate) in
    let cena_statice = ApplyRate (statice_count, statice_rate) in
    let cena_chryzantemy = ApplyRate (chryzantema_count, chryzantema_rate) in
    let sum_spec : (kytice, e_cena) sum proof =
      Axiom (PSum { whole = "kytice"; entity = ("cena", Measured "Kč") })
    in
    sum cena_ruze + cena_statice + cena_chryzantemy =: sum_spec

  let run () =
    print_endline "=== 7. Kytice ===";
    print_deduction_tree theorem;
    assert_prop_str "Kytice" theorem "C(kytice, cena [Kč])";
    assert_metrics "Kytice" theorem ~expected_depth:4 ~expected_width:12
end

(* 8. 4-složkový rozpočet (N-ary RATIOS z deduction/bin/main.ml) *)
module Budget = struct
  type rozpocet and bydleni and jidlo and doprava and zabava
  type penize and koruny

  type parts = bydleni * (jidlo * (doprava * (zabava * unit)))

  let ratios : (rozpocet, parts, penize) ratios proof =
    Axiom
      (PRatios
         {
           whole = "rozpočet";
           parts = "bydlení" :: "jídlo" :: "doprava" :: "zábava" :: Nil;
           kind = "peníze";
         })

  let jidlo_role : (jidlo, rozpocet, parts) ratio_role = Part (Next Here)

  let zabava_role : (zabava, rozpocet, parts) ratio_role =
    Part (Next (Next (Next Here)))

  let food : (jidlo, penize * koruny measured) container proof =
    Axiom
      (PContainer { agent = "jídlo"; entity = ("peníze", Measured "Kč") })

  let entertainment : (zabava, penize * koruny measured) container proof =
    FromRatios
      {
        ratios;
        known = food;
        known_role = jidlo_role;
        target_role = zabava_role;
      }

  let run () =
    print_endline "=== 8. Rozpočet (4 části) ===";
    print_deduction_tree entertainment;
    assert_prop_str "Budget" entertainment "C(zábava, peníze [Kč])";
    assert_metrics "Budget" entertainment ~expected_depth:1 ~expected_width:2
end

let () =
  ChickenEgg.run ();
  Percent.run ();
  Proportionality.run ();
  Compare.run ();
  MeasuringScale.run ();
  Shapes.run ();
  Kytice.run ();
  Budget.run ();
  print_endline "All math-deduction example tests passed!"
