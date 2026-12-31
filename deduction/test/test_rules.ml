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

(* 1. Porovnávání (Comparisons: COMP, COMP-RATIO, COMP-DIFF, COMP-ANGLE) *)
module TestComparisons = struct
  type aja and honzik and dohromady and sesity
  type e_sesity = sesity * counted
  type alfa and beta and uhel and deg
  type e_uhel = uhel * deg measured

  let c_aja : (aja, e_sesity) container proof =
    Axiom (PContainer { agent = "Ája"; entity = ("sešity", Counted) })

  let c_honzik : (honzik, e_sesity) container proof =
    Axiom (PContainer { agent = "Honzík"; entity = ("sešity", Counted) })

  let c_dohromady : (dohromady, e_sesity) container proof =
    Axiom (PContainer { agent = "dohromady"; entity = ("sešity", Counted) })

  let comp_h_a : (honzik, aja, e_sesity) comp proof =
    Axiom
      (PComp
         { agent_a = "Honzík"; agent_b = "Ája"; entity = ("sešity", Counted) })

  let comp_ratio_h_a : (honzik, aja, sesity) comp_ratio proof =
    Axiom (PCompRatio { agent_a = "Honzík"; agent_b = "Ája"; kind = "sešity" })

  let comp_diff_spec : (dohromady, honzik, aja, e_sesity) comp_diff proof =
    Axiom
      (PCompDiff
         {
           minuend = "dohromady";
           subtrahend = "Honzík";
           diff = "Ája";
           entity = ("sešity", Counted);
         })

  let c_alfa : (alfa, e_uhel) container proof =
    Axiom (PContainer { agent = "alfa"; entity = ("úhel", Measured "°") })

  let rel_supp : (alfa, beta, supplementary) comp_angle proof =
    Axiom
      (PCompAngle { angle_a = "alfa"; angle_b = "beta"; rel = "supplementary" })

  let rel_comp : (alfa, beta, complementary) comp_angle proof =
    Axiom
      (PCompAngle { angle_a = "alfa"; angle_b = "beta"; rel = "complementary" })

  let rel_corr : (alfa, beta, corresponding) comp_angle proof =
    Axiom
      (PCompAngle { angle_a = "alfa"; angle_b = "beta"; rel = "corresponding" })

  let run () =
    let derived_comp : (honzik, aja, e_sesity) comp proof =
      DeriveComp (c_honzik, c_aja)
    in
    assert_prop_str "DeriveComp" derived_comp "COMP(Honzík vs Ája, sešity)";
    assert_metrics "DeriveComp" derived_comp ~expected_depth:1 ~expected_width:2;

    let applied_comp : (honzik, e_sesity) container proof =
      ApplyComp (c_aja, comp_h_a)
    in
    assert_prop_str "ApplyComp" applied_comp "C(Honzík, sešity)";
    assert_metrics "ApplyComp" applied_comp ~expected_depth:1 ~expected_width:2;

    let inverted_comp : (aja, e_sesity) container proof =
      ApplyCompInvert (c_honzik, comp_h_a)
    in
    assert_prop_str "ApplyCompInvert" inverted_comp "C(Ája, sešity)";
    assert_metrics "ApplyCompInvert" inverted_comp
      ~expected_depth:1 ~expected_width:2;

    let derived_ratio : (honzik, aja, sesity) comp_ratio proof =
      c_honzik // c_aja
    in
    assert_prop_str "DeriveCompRatio" derived_ratio
      "COMP-RATIO(Honzík vs Ája, sešity)";

    let applied_ratio : (honzik, e_sesity) container proof =
      ApplyCompRatio (c_aja, comp_ratio_h_a)
    in
    assert_prop_str "ApplyCompRatio" applied_ratio "C(Honzík, sešity)";

    let inverted_ratio : (aja, e_sesity) container proof =
      ApplyCompRatioInvert (c_honzik, comp_ratio_h_a)
    in
    assert_prop_str "ApplyCompRatioInvert" inverted_ratio "C(Ája, sešity)";

    let diff_aja : (aja, e_sesity) container proof =
      DeriveCompDiff (c_dohromady, c_honzik, comp_diff_spec)
    in
    assert_prop_str "DeriveCompDiff" diff_aja "C(Ája, sešity)";
    assert_metrics "DeriveCompDiff" diff_aja ~expected_depth:1 ~expected_width:3;

    let minuend_whole : (dohromady, e_sesity) container proof =
      RecoverMinuend (c_honzik, diff_aja, comp_diff_spec)
    in
    assert_prop_str "RecoverMinuend" minuend_whole "C(dohromady, sešity)";
    assert_metrics "RecoverMinuend" minuend_whole
      ~expected_depth:2 ~expected_width:5;

    let sub_honzik : (honzik, e_sesity) container proof =
      RecoverSubtrahend (c_dohromady, diff_aja, comp_diff_spec)
    in
    assert_prop_str "RecoverSubtrahend" sub_honzik "C(Honzík, sešity)";
    assert_metrics "RecoverSubtrahend" sub_honzik
      ~expected_depth:2 ~expected_width:5;

    let beta_supp : (beta, e_uhel) container proof =
      DeriveAngle (c_alfa, rel_supp)
    in
    let beta_comp : (beta, e_uhel) container proof =
      DeriveAngle (c_alfa, rel_comp)
    in
    let beta_corr : (beta, e_uhel) container proof =
      DeriveAngle (c_alfa, rel_corr)
    in
    assert_prop_str "DeriveAngle(supp)" beta_supp "C(beta, úhel [°])";
    assert_prop_str "DeriveAngle(comp)" beta_comp "C(beta, úhel [°])";
    assert_prop_str "DeriveAngle(corr)" beta_corr "C(beta, úhel [°])";

    let alfa_from_beta : (alfa, e_uhel) container proof =
      DeriveAngleInvert (beta_supp, rel_supp)
    in
    assert_prop_str "DeriveAngleInvert(supp)" alfa_from_beta
      "C(alfa, úhel [°])";
    assert_metrics "DeriveAngleInvert(supp)" alfa_from_beta
      ~expected_depth:2 ~expected_width:3
end

(* 2. Část z celku & Poměry (RATIO, COMPLEMENT, RATIOS) *)
module TestRatios = struct
  type trida and chlapci and divky and zaci
  type e_zaci = zaci * counted

  let c_trida : (trida, e_zaci) container proof =
    Axiom (PContainer { agent = "třída"; entity = ("žáci", Counted) })

  let c_chlapci : (chlapci, e_zaci) container proof =
    Axiom (PContainer { agent = "chlapci"; entity = ("žáci", Counted) })

  let r_chlapci : (trida, chlapci, zaci) ratio proof =
    Axiom (PRatio { whole = "třída"; part = "chlapci"; kind = "žáci" })

  let comp_divky : (trida, chlapci, divky, zaci) complement proof =
    Axiom
      (PComplement
         { whole = "třída"; part = "chlapci"; comp = "dívky"; kind = "žáci" })

  type parts2 = chlapci * (divky * unit)

  let ratios_2 : (trida, parts2, zaci) ratios proof =
    Axiom
      (PRatios
         { whole = "třída"; parts = "chlapci" :: "dívky" :: Nil; kind = "žáci" })

  let role_whole : (trida, trida, parts2) ratio_role = Whole
  let role_chlapci : (chlapci, trida, parts2) ratio_role = Part Here
  let role_divky : (divky, trida, parts2) ratio_role = Part (Next Here)

  let run () =
    let part_boys : (chlapci, e_zaci) container proof =
      PartFromWhole (c_trida, r_chlapci)
    in
    assert_prop_str "PartFromWhole" part_boys "C(chlapci, žáci)";

    let whole_class : (trida, e_zaci) container proof =
      WholeFromPart (c_chlapci, r_chlapci)
    in
    assert_prop_str "WholeFromPart" whole_class "C(třída, žáci)";

    let derived_ratio : (trida, chlapci, zaci) ratio proof =
      DeriveRatio (c_trida, c_chlapci)
    in
    assert_prop_str "DeriveRatio" derived_ratio "RATIO(chlapci / třída, žáci)";

    let comp_ratio_girls : (trida, divky, zaci) ratio proof =
      DeriveComplement (derived_ratio, comp_divky)
    in
    assert_prop_str "DeriveComplement" comp_ratio_girls
      "RATIO(dívky / třída, žáci)";

    let comp_ratio_from_ratio : (trida, chlapci, zaci) comp_ratio proof =
      RatioToCompRatio r_chlapci
    in
    assert_prop_str "RatioToCompRatio" comp_ratio_from_ratio
      "COMP-RATIO(třída vs chlapci, žáci)";
    assert_metrics "RatioToCompRatio" comp_ratio_from_ratio
      ~expected_depth:1 ~expected_width:1;
    let whole_via_comp_ratio : (trida, e_zaci) container proof =
      ApplyCompRatio (c_chlapci, comp_ratio_from_ratio)
    in
    assert_prop_str "ApplyCompRatio(RatioToCompRatio)" whole_via_comp_ratio
      "C(třída, žáci)";;

    let girls_from_whole : (divky, e_zaci) container proof =
      FromRatios
        {
          ratios = ratios_2;
          known = c_trida;
          known_role = role_whole;
          target_role = role_divky;
        }
    in
    assert_prop_str "FromRatios(Whole->Part)" girls_from_whole "C(dívky, žáci)";

    let whole_from_boys : (trida, e_zaci) container proof =
      FromRatios
        {
          ratios = ratios_2;
          known = c_chlapci;
          known_role = role_chlapci;
          target_role = role_whole;
        }
    in
    assert_prop_str "FromRatios(Part->Whole)" whole_from_boys "C(třída, žáci)";

    let girls_from_boys : (divky, e_zaci) container proof =
      FromRatios
        {
          ratios = ratios_2;
          known = c_chlapci;
          known_role = role_chlapci;
          target_role = role_divky;
        }
    in
    assert_prop_str "FromRatios(Part->Part)" girls_from_boys "C(dívky, žáci)"
end

(* 3. Škálování & Posuny (SCALE, SCALE-INVERT, SLIDE, SLIDE-INVERT) *)
module TestScaleSlide = struct
  type cislo and hodnota
  type e_hodnota = hodnota * counted

  let c_cislo : (cislo, e_hodnota) container proof =
    Axiom (PContainer { agent = "číslo"; entity = ("hodnota", Counted) })

  let scale_3x : (cislo, hodnota) scale_factor proof =
    Axiom (PScaleFactor { agent = "číslo"; kind = "hodnota" })

  let slide_3 : (cislo, e_hodnota) slide_offset proof =
    Axiom (PSlideOffset { agent = "číslo"; entity = ("hodnota", Counted) })

  let run () =
    let s1 = c_cislo *^ scale_3x in
    let s2 = s1 /^ scale_3x in
    let sl1 = c_cislo +^ slide_3 in
    let sl2 = sl1 -^ slide_3 in
    assert_prop_str "Scale" s1 "C(číslo, hodnota)";
    assert_prop_str "ScaleInvert" s2 "C(číslo, hodnota)";
    assert_prop_str "Slide" sl1 "C(číslo, hodnota)";
    assert_prop_str "SlideInvert" sl2 "C(číslo, hodnota)";
    assert_metrics "ScaleInvert" s2 ~expected_depth:2 ~expected_width:3
end

(* 4. Stav a změna stavu pomocí comp_diff a složeného agenta (before / after) *)
module TestStateTransfer = struct
  type aja and honzik
  type zmena and dar
  type sesity
  type e_sesity = sesity * counted

  let c_aja_before : (aja * before, e_sesity) container proof =
    Axiom (PContainer { agent = "Ája (před)"; entity = ("sešity", Counted) })

  let c_aja_after : (aja * after, e_sesity) container proof =
    Axiom (PContainer { agent = "Ája (po)"; entity = ("sešity", Counted) })

  let c_honzik_before : (honzik * before, e_sesity) container proof =
    Axiom (PContainer { agent = "Honzík (před)"; entity = ("sešity", Counted) })

  let delta_spec : (aja * after, aja * before, zmena, e_sesity) comp_diff proof
      =
    Axiom
      (PCompDiff
         {
           minuend = "Ája (po)";
           subtrahend = "Ája (před)";
           diff = "Ája změna";
           entity = ("sešity", Counted);
         })

  let run () =
    (* Změna stavu (dříve Delta) pomocí comp_diff + (agent * before) / (agent * after) *)
    let derived_delta : (zmena, e_sesity) container proof =
      DeriveCompDiff (c_aja_after, c_aja_before, delta_spec)
    in
    assert_prop_str "StateDelta.Derive" derived_delta "C(Ája změna, sešity)";

    let applied_after : (aja * after, e_sesity) container proof =
      RecoverMinuend (c_aja_before, derived_delta, delta_spec)
    in
    assert_prop_str "StateDelta.RecoverAfter" applied_after
      "C(Ája (po), sešity)";

    (* Převod mezi agenty pomocí Syntax.mk_transfer *)
    let ( (s_diff : (aja * before, aja * after, dar, e_sesity) comp_diff proof),
          (r_diff :
            (honzik * after, honzik * before, dar, e_sesity) comp_diff proof) )
        =
      mk_transfer ~sender:"Ája" ~receiver:"Honzík" ~amount_agent:"převod"
        ~entity:("sešity", Counted)
    in
    let transferred : (dar, e_sesity) container proof =
      DeriveCompDiff (c_aja_before, c_aja_after, s_diff)
    in
    assert_prop_str "Transfer.Amount" transferred "C(převod, sešity)";

    let honzik_after : (honzik * after, e_sesity) container proof =
      RecoverMinuend (c_honzik_before, transferred, r_diff)
    in
    assert_prop_str "Transfer.ReceiverAfter" honzik_after
      "C(Honzík (po), sešity)";
    assert_metrics "Transfer.ReceiverAfter" honzik_after
      ~expected_depth:2 ~expected_width:5;

    let aja_before_rec : (aja * before, e_sesity) container proof =
      RecoverMinuend (c_aja_after, transferred, s_diff)
    in
    assert_prop_str "Transfer.SenderBefore" aja_before_rec
      "C(Ája (před), sešity)"
end

(* 5. Rozdělování (RATE & QUOTA) *)
module TestRateQuota = struct
  type petr and penize and kc and rohlik
  type e_penize = penize * kc measured
  type e_rohlik = rohlik * counted
  type tyc and skupina and k_delka and m
  type e_skupina = skupina * counted
  type e_tyc_m = k_delka * m measured
  type sklad and bedna and jablka
  type e_jablka = jablka * counted

  let c_petr_kc : (petr, e_penize) container proof =
    Axiom (PContainer { agent = "Petr"; entity = ("peníze", Measured "Kč") })

  let c_petr_rohlik : (petr, e_rohlik) container proof =
    Axiom (PContainer { agent = "Petr"; entity = ("rohlík", Counted) })

  let c_tyc_m : (tyc, e_tyc_m) container proof =
    Axiom (PContainer { agent = "tyč"; entity = ("délka", Measured "m") })

  let q_size : (tyc, e_tyc_m) container proof =
    Axiom (PContainer { agent = "tyč"; entity = ("délka", Measured "m") })

  let run () =
    let r_rohlik : (petr, e_penize, e_rohlik) rate proof =
      DeriveRate (c_petr_kc, c_petr_rohlik)
    in
    assert_prop_str "DeriveRate" r_rohlik
      "RATE(Petr: peníze [Kč] / rohlík)";

    let p_kc : (petr, e_penize) container proof = c_petr_rohlik *% r_rohlik in
    assert_prop_str "ApplyRate" p_kc "C(Petr, peníze [Kč])";

    let p_rohlik : (petr, e_rohlik) container proof = p_kc /% r_rohlik in
    assert_prop_str "ApplyRateInvert" p_rohlik "C(Petr, rohlík)";

    let q : (tyc, tyc, e_skupina, e_tyc_m) quota proof =
      DeriveQuota (c_tyc_m, q_size)
    in
    assert_prop_str "DeriveQuota" q "QUOTA(tyč: skupina po délka [m])";

    let grp_cnt : (tyc, e_skupina) container proof = QuotaGroupCount q in
    assert_prop_str "QuotaGroupCount" grp_cnt "C(tyč, skupina)";

    let rem : ((tyc, tyc) rest_of, e_tyc_m) container proof =
      QuotaRemainder q
    in
    assert_prop_str "QuotaRemainder" rem "C(zbytek(tyč), délka [m])";

    let sz : (tyc, e_tyc_m) container proof = QuotaSize q in
    assert_prop_str "QuotaSize" sz "C(tyč, délka [m])";

    (* Oddělený agent celku ('total = sklad) a dávky/skupiny ('group = bedna) *)
    let c_sklad : (sklad, e_jablka) container proof =
      Axiom (PContainer { agent = "sklad"; entity = ("jablka", Counted) })
    in
    let q_bedna : (bedna, e_jablka) container proof =
      Axiom (PContainer { agent = "bedna"; entity = ("jablka", Counted) })
    in
    let q_jablka : (sklad, bedna, e_skupina, e_jablka) quota proof =
      DeriveQuota (c_sklad, q_bedna)
    in
    assert_prop_str "DeriveQuota(distinct)" q_jablka
      "QUOTA(sklad -> bedna: skupina po jablka)";
    let pocet_beden : (bedna, e_skupina) container proof =
      QuotaGroupCount q_jablka
    in
    assert_prop_str "QuotaGroupCount(distinct)" pocet_beden
      "C(bedna, skupina)";
    let zbytek_sklad : ((sklad, bedna) rest_of, e_jablka) container proof =
      QuotaRemainder q_jablka
    in
    assert_prop_str "QuotaRemainder(distinct)" zbytek_sklad
      "C(zbytek(sklad / bedna), jablka)";
    assert_metrics "QuotaRemainder(distinct)" zbytek_sklad ~expected_depth:2
      ~expected_width:2;
    let velikost_bedny : (bedna, e_jablka) container proof =
      QuotaSize q_jablka
    in
    assert_prop_str "QuotaSize(distinct)" velikost_bedny "C(bedna, jablka)";
    assert_metrics "QuotaSize(distinct)" velikost_bedny ~expected_depth:2
      ~expected_width:2
end

(* 6. Spojování, Jednotky, Zaokrouhlování, GCD, LCD, Výrazy & Posloupnosti *)
module TestCombineMisc = struct
  type aja and honzik and pepa and dohromady and sesity
  type e_sesity = sesity * counted
  type sirka and delka and vyska and objem and k_delka and k_objem and m and m3
  type e_delka_m = k_delka * m measured
  type e_objem_m3 = k_objem * m3 measured
  type hmotnost and kg and g
  type prumer and polomer and cm
  type e_delka_cm = k_delka * cm measured
  type pos and pozice and seq_node and ctverec
  type tyc1_a and tyc2_a and gcd_tyc and dvojice and trojice and ctverice and lcm_osoby and osoby

  let run () =
    let a : (aja, e_sesity) container proof =
      Axiom (PContainer { agent = "Ája"; entity = ("sešity", Counted) })
    in
    let b : (honzik, e_sesity) container proof =
      Axiom (PContainer { agent = "Honzík"; entity = ("sešity", Counted) })
    in
    let c : (pepa, e_sesity) container proof =
      Axiom (PContainer { agent = "Pepa"; entity = ("sešity", Counted) })
    in
    let sum_spec : (dohromady, e_sesity) sum proof =
      Axiom
        (PSum { whole = "dohromady"; entity = ("sešity", Counted) })
    in
    let total : (dohromady, e_sesity) container proof =
      sum a + b + c =: sum_spec
    in
    assert_prop_str "ApplySum" total "C(dohromady, sešity)";
    assert_metrics "ApplySum" total ~expected_depth:1 ~expected_width:4;

    let w : (sirka, e_delka_m) container proof =
      Axiom (PContainer { agent = "šířka"; entity = ("délka", Measured "m") })
    in
    let l : (delka, e_delka_m) container proof =
      Axiom (PContainer { agent = "délka"; entity = ("délka", Measured "m") })
    in
    let h : (vyska, e_delka_m) container proof =
      Axiom (PContainer { agent = "výška"; entity = ("délka", Measured "m") })
    in
    let prod_spec : (objem, e_objem_m3) product proof =
      Axiom
        (PProduct { whole = "objem"; entity = ("objem", Measured "m3") })
    in
    let vol : (objem, e_objem_m3) container proof =
      prod w * l * h =: prod_spec
    in
    assert_prop_str "ApplyProduct" vol "C(objem, objem [m3])";

    let honzik_kg : (honzik, hmotnost * kg measured) container proof =
      Axiom
        (PContainer { agent = "Honzík"; entity = ("hmotnost", Measured "kg") })
    in
    let kg_to_g : (kg, g) unit_conv proof =
      Axiom (PUnitConv { from_unit = "kg"; to_unit = "g" })
    in
    let honzik_g : (honzik, hmotnost * g measured) container proof =
      ConvertUnit (honzik_kg, kg_to_g)
    in
    assert_prop_str "ConvertUnit" honzik_g "C(Honzík, hmotnost [g])";

    let round_spec : round_spec proof =
      Axiom (PRoundSpec { agent = "Honzík" })
    in
    let rounded : (honzik, hmotnost * g measured) container proof =
      Round (honzik_g, round_spec)
    in
    assert_prop_str "Round" rounded "C(Honzík, hmotnost [g])";

    let tyc1 : (tyc1_a, e_delka_m) container proof =
      Axiom (PContainer { agent = "tyč 1"; entity = ("délka", Measured "m") })
    in
    let tyc2 : (tyc2_a, e_delka_m) container proof =
      Axiom (PContainer { agent = "tyč 2"; entity = ("délka", Measured "m") })
    in
    let gcd_spec : (gcd_tyc, e_delka_m) gcd proof =
      Axiom
        (PGcd { whole = "největší díl"; entity = ("délka", Measured "m") })
    in
    let g_res : (gcd_tyc, e_delka_m) container proof =
      gcd tyc1 + tyc2 =: gcd_spec
    in
    assert_prop_str "ComputeGcd" g_res "C(největší díl, délka [m])";
    assert_metrics "ComputeGcd" g_res ~expected_depth:1 ~expected_width:3;

    let d2 : (dvojice, osoby * counted) container proof =
      Axiom (PContainer { agent = "dvojice"; entity = ("osob", Counted) })
    in
    let t3 : (trojice, osoby * counted) container proof =
      Axiom (PContainer { agent = "trojice"; entity = ("osob", Counted) })
    in
    let q4 : (ctverice, osoby * counted) container proof =
      Axiom (PContainer { agent = "čtveřice"; entity = ("osob", Counted) })
    in
    let lcd_spec : (lcm_osoby, osoby * counted) lcd proof =
      Axiom (PLcd { whole = "společný násobek"; entity = ("osob", Counted) })
    in
    let l_res : (lcm_osoby, osoby * counted) container proof =
      lcd d2 + t3 + q4 =: lcd_spec
    in
    assert_prop_str "ComputeLcd" l_res "C(společný násobek, osob)";
    assert_metrics "ComputeLcd" l_res ~expected_depth:1 ~expected_width:4;

    let c_prumer : (prumer, e_delka_cm) container proof =
      Axiom (PContainer { agent = "průměr"; entity = ("délka", Measured "cm") })
    in
    let ratio_polomer : (prumer, polomer, k_delka) ratio proof =
      Axiom (PRatio { whole = "průměr"; part = "poloměr"; kind = "délka" })
    in
    let c_polomer : (polomer, e_delka_cm) container proof =
      PartFromWhole (c_prumer, ratio_polomer)
    in
    assert_prop_str "PartFromWhole(poloměr)" c_polomer "C(poloměr, délka [cm])";

    let c_pos : (pos, pozice * counted) container proof =
      Axiom (PContainer { agent = "č. 10"; entity = ("pozice", Counted) })
    in
    let seq_arith : (seq_node, pos, ctverec * counted) sequence_rule proof =
      Axiom
        (PSequenceRule
           { seq = "aritmetická posloupnost"; entity = ("čtverec", Counted) })
    in
    let term_10 : (seq_node, ctverec * counted) container proof =
      EvalSequence (c_pos, seq_arith)
    in
    assert_prop_str "EvalSequence" term_10
      "C(aritmetická posloupnost, čtverec)"
end

(* 7. EqualAgent and EqualEntity *)
module TestEqual = struct
  type agent_a and agent_b
  type kusy and hmotnost and zamek

  let run () =
    let base : (agent_a, kusy * counted) container proof =
      Axiom (PContainer { agent = "krabice"; entity = ("kusy", Counted) })
    in
    let agent_eq : (agent_a, agent_b, kusy * counted) agent_eq proof =
      Axiom
        (PAgentEq
           { from_agent = "krabice"; to_agent = "balík"; entity = ("kusy", Counted) })
    in
    let eq_agent : (agent_b, kusy * counted) container proof =
      EqualAgent (base, agent_eq)
    in
    assert_prop_str "EqualAgent" eq_agent "C(balík, kusy)";
    assert_metrics "EqualAgent" eq_agent ~expected_depth:1 ~expected_width:2;

    let eq_sym : (agent_a, kusy * counted) container proof =
      EqualAgent (eq_agent, SymAgentEq agent_eq)
    in
    assert_prop_str "SymAgentEq" eq_sym "C(krabice, kusy)";
    assert_metrics "SymAgentEq" eq_sym ~expected_depth:2 ~expected_width:3;

    let entity_eq : (agent_a, kusy, zamek, counted) entity_eq proof =
      Axiom
        (PEntityEq
           {
             agent = "krabice";
             from_kind = "kusy";
             to_kind = "zámek";
             unit_spec = Counted;
           })
    in
    let eq_entity : (agent_a, zamek * counted) container proof =
      EqualEntity (base, entity_eq)
    in
    assert_prop_str "EqualEntity" eq_entity "C(krabice, zámek)";
    assert_metrics "EqualEntity" eq_entity ~expected_depth:1 ~expected_width:2;

    let entity_eq_b : (agent_b, kusy, zamek, counted) entity_eq proof =
      Axiom
        (PEntityEq
           {
             agent = "balík";
             from_kind = "kusy";
             to_kind = "zámek";
             unit_spec = Counted;
           })
    in
    let eq_both : (agent_b, zamek * counted) container proof =
      (base @= agent_eq) @== entity_eq_b
    in
    assert_prop_str "EqualAgent+EqualEntity" eq_both "C(balík, zámek)";
    assert_metrics "EqualAgent+EqualEntity" eq_both
      ~expected_depth:2 ~expected_width:3
end

let () =
  TestComparisons.run ();
  TestRatios.run ();
  TestScaleSlide.run ();
  TestStateTransfer.run ();
  TestRateQuota.run ();
  TestCombineMisc.run ();
  TestEqual.run ();
  print_endline "All inference rule tests in test_rules.ml passed!"
