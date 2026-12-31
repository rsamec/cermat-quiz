open My_deduce.Predicates
open My_deduce.Witness
open My_deduce.Rules
open My_deduce.Rules.Syntax
open My_deduce.Analyzer
open My_eval

let assert_prop_str label proof expected =
  let actual = format_conclusion proof in
  if actual <> expected then
    failwith
      (Printf.sprintf "[%s] Expected conclusion %S, got %S" label expected actual)

let assert_metrics label proof ~expected_depth ~expected_width =
  let d = depth proof and w = width proof in
  if d <> expected_depth || w <> expected_width then
    failwith
      (Printf.sprintf
         "[%s] Expected (depth=%d, width=%d), got (depth=%d, width=%d)"
         label expected_depth expected_width d w)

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

(* Úloha Autobus (src/math/autobus.ts):
   Na zastávce B nastoupilo 2x více lidí, než z něj vystoupilo. Totéž na zastávce D.
   |            | A | B | C | D | E  |
   | vystoupili | 0 | 2 | 4 |   | 13 |
   | nastoupili |   |   |   | 6 | 0  |
   | odjeli     | 7 |   |   |   | X  |
   Kolik lidí nastoupilo na zastávce C? (Výsledek: 5 lidí) *)

(* 1. Plná verze se všemi zastávkovými stavy (arrived / after_out / departed) a EqualAgent přejezdy *)
module BusProblem = struct
  (* 1. Entita *)
  type lidi

  (* 2. Agenti a časové vrstvy *)
  type bus
  type zast_A and zast_B and zast_C and zast_D and zast_E
  type arrived and after_out and departed
  type nastoupili and vystoupili

  (* Syntaktický cukr pro krok na zastávce:
     - výstup sníží stav z (s * arrived) na (s * after_out)
     - nástup zvýší stav z (s * after_out) na (s * departed) *)
  let stop_step ~(stop_name : string) =
    let out_diff :
        ( bus * ('s * arrived),
          bus * ('s * after_out),
          vystoupili * 's,
          lidi * counted )
        comp_diff
        proof =
      Axiom
        (PCompDiff
           {
             minuend = stop_name ^ ": příjezd";
             subtrahend = stop_name ^ ": po výstupu";
             diff = stop_name ^ ": vystoupili";
             entity = ("lidi", Counted);
           })
    in
    let in_diff :
        ( bus * ('s * departed),
          bus * ('s * after_out),
          nastoupili * 's,
          lidi * counted )
        comp_diff
        proof =
      Axiom
        (PCompDiff
           {
             minuend = stop_name ^ ": odjezd";
             subtrahend = stop_name ^ ": po výstupu";
             diff = stop_name ^ ": nastoupili";
             entity = ("lidi", Counted);
           })
    in
    (out_diff, in_diff)

  (* =====================================================================
     AXIOMY ZE ZADÁNÍ
     ===================================================================== *)

  (* Tabulka: známé počty *)
  let a_dep : (bus * (zast_A * departed), lidi * counted) container proof =
    Axiom (PContainer { agent = "A: odjezd"; entity = ("lidi", Counted) })

  let b_out : (vystoupili * zast_B, lidi * counted) container proof =
    Axiom (PContainer { agent = "B: vystoupili"; entity = ("lidi", Counted) })

  let c_out : (vystoupili * zast_C, lidi * counted) container proof =
    Axiom (PContainer { agent = "C: vystoupili"; entity = ("lidi", Counted) })

  let d_in : (nastoupili * zast_D, lidi * counted) container proof =
    Axiom (PContainer { agent = "D: nastoupili"; entity = ("lidi", Counted) })

  let e_out : (vystoupili * zast_E, lidi * counted) container proof =
    Axiom (PContainer { agent = "E: vystoupili"; entity = ("lidi", Counted) })

  (* Slovní podmínka: na B a D nastoupilo 2x více lidí, než vystoupilo *)
  let ratio_b :
      (nastoupili * zast_B, vystoupili * zast_B, lidi) comp_ratio proof =
    Axiom
      (PCompRatio
         { agent_a = "B: nastoupili"; agent_b = "B: vystoupili"; kind = "lidi" })

  let ratio_d :
      (nastoupili * zast_D, vystoupili * zast_D, lidi) comp_ratio proof =
    Axiom
      (PCompRatio
         { agent_a = "D: nastoupili"; agent_b = "D: vystoupili"; kind = "lidi" })

  (* Přejezdy mezi zastávkami (odjezd ze zastávky X = příjezd na X+1) *)
  let drive_ab :
      (bus * (zast_A * departed), bus * (zast_B * arrived), lidi * counted)
      agent_eq
      proof =
    Axiom
      (PAgentEq
         {
           from_agent = "A: odjezd";
           to_agent = "B: příjezd";
           entity = ("lidi", Counted);
         })

  let drive_bc :
      (bus * (zast_B * departed), bus * (zast_C * arrived), lidi * counted)
      agent_eq
      proof =
    Axiom
      (PAgentEq
         {
           from_agent = "B: odjezd";
           to_agent = "C: příjezd";
           entity = ("lidi", Counted);
         })

  let drive_cd :
      (bus * (zast_C * departed), bus * (zast_D * arrived), lidi * counted)
      agent_eq
      proof =
    Axiom
      (PAgentEq
         {
           from_agent = "C: odjezd";
           to_agent = "D: příjezd";
           entity = ("lidi", Counted);
         })

  let drive_de :
      (bus * (zast_D * departed), bus * (zast_E * arrived), lidi * counted)
      agent_eq
      proof =
    Axiom
      (PAgentEq
         {
           from_agent = "D: odjezd";
           to_agent = "E: příjezd";
           entity = ("lidi", Counted);
         })

  (* Konečná stanice E: všichni, kdo přijeli, vystoupili *)
  let terminal_e :
      (bus * (zast_E * arrived), vystoupili * zast_E, lidi * counted) agent_eq
      proof =
    Axiom
      (PAgentEq
         {
           from_agent = "E: příjezd";
           to_agent = "E: vystoupili";
           entity = ("lidi", Counted);
         })

  (* Rovnice zastávek ze syntaktického cukru *)
  let b_out_diff, b_in_diff = stop_step ~stop_name:"B"
  let c_out_diff, c_in_diff = stop_step ~stop_name:"C"
  let d_out_diff, d_in_diff = stop_step ~stop_name:"D"

  (* =====================================================================
     ODVOZENÍ (DŮKAZ)
     ===================================================================== *)
  let theorem : (nastoupili * zast_C, lidi * counted) container proof =
    (* 1. Krok dopředu (A -> B -> C příjezd) *)
    let b_arr = a_dep @= drive_ab in
    let b_mid = b_arr -. b_out =: b_out_diff in
    let b_dep = b_mid +. b_out *@ ratio_b =: b_in_diff in
    let c_arr = b_dep @= drive_bc in
    let c_mid = c_arr -. c_out =: c_out_diff in
    (* Víme, že c_mid = 5 lidí *)

    (* 2. Krok dozadu z konečné (E -> D -> C odjezd) *)
    let e_arr = e_out @= sym terminal_e in
    let d_dep = e_arr @= sym drive_de in
    let d_mid = d_dep -. d_in =: d_in_diff in
    let d_arr = d_mid +. d_in /@ ratio_d =: d_out_diff in
    let c_dep = d_arr @= sym drive_cd in
    (* Víme, že c_dep = 10 lidí *)

    (* 3. Finální výpočet: c_in = c_dep - c_mid = 10 - 5 = 5 *)
    c_dep -- c_mid =: c_in_diff

  let env =
    Env.empty |> Env.bind_int a_dep 7 |> Env.bind_int b_out 2
    |> Env.bind_int c_out 4 |> Env.bind_int d_in 6 |> Env.bind_int e_out 13
    |> Env.bind_int ratio_b 2 |> Env.bind_int ratio_d 2

  let run () =
    print_endline "=== Autobus (Full: BusProblem, nastoupili C = 5 lidí) ===";
    print_deduction_tree theorem;
    assert_prop_str "BusProblem.theorem" theorem "C(C: nastoupili, lidi)";
    let res = Eval.verify ~strict:true ~expected:5.0 env theorem in
    Eval.print_result res;
    assert_verified "BusProblem.theorem" ~expected:5.0 res
end

(* 2. Zjednodušená verze: úseky leg_AB/BC/CD/DE přímo bez mezizastávkových EqualAgent *)
module BusProblemClean = struct
  type lidi
  type bus
  type zast_B and zast_C and zast_D and zast_E
  type nastoupili and vystoupili

  (* Stavy autobusu na trase (úseky mezi zastávkami a mezistavy po výstupu) *)
  type leg_AB and leg_BC and leg_CD and leg_DE
  type mid_B and mid_C and mid_D

  (* Jediný smart konstruktor pro zastávku: propojí příjezdový úsek, mezistav a odjezdový úsek *)
  let stop_step ~(stop_name : string) =
    let out_diff :
        (bus * 'leg_in, bus * 'mid, vystoupili * 'stop, lidi * counted)
        comp_diff
        proof =
      Axiom
        (PCompDiff
           {
             minuend = stop_name ^ ": příjezd";
             subtrahend = stop_name ^ ": po výstupu";
             diff = stop_name ^ ": vystoupili";
             entity = ("lidi", Counted);
           })
    in
    let in_diff :
        (bus * 'leg_out, bus * 'mid, nastoupili * 'stop, lidi * counted)
        comp_diff
        proof =
      Axiom
        (PCompDiff
           {
             minuend = stop_name ^ ": odjezd";
             subtrahend = stop_name ^ ": po výstupu";
             diff = stop_name ^ ": nastoupili";
             entity = ("lidi", Counted);
           })
    in
    (out_diff, in_diff)

  (* Axiomy ze zadání *)
  let a_dep : (bus * leg_AB, lidi * counted) container proof =
    Axiom (PContainer { agent = "A: odjezd"; entity = ("lidi", Counted) })

  let b_out : (vystoupili * zast_B, lidi * counted) container proof =
    Axiom (PContainer { agent = "B: vystoupili"; entity = ("lidi", Counted) })

  let c_out : (vystoupili * zast_C, lidi * counted) container proof =
    Axiom (PContainer { agent = "C: vystoupili"; entity = ("lidi", Counted) })

  let d_in : (nastoupili * zast_D, lidi * counted) container proof =
    Axiom (PContainer { agent = "D: nastoupili"; entity = ("lidi", Counted) })

  let e_out : (vystoupili * zast_E, lidi * counted) container proof =
    Axiom (PContainer { agent = "E: vystoupili"; entity = ("lidi", Counted) })

  let ratio_b :
      (nastoupili * zast_B, vystoupili * zast_B, lidi) comp_ratio proof =
    Axiom
      (PCompRatio
         { agent_a = "B: nastoupili"; agent_b = "B: vystoupili"; kind = "lidi" })

  let ratio_d :
      (nastoupili * zast_D, vystoupili * zast_D, lidi) comp_ratio proof =
    Axiom
      (PCompRatio
         { agent_a = "D: nastoupili"; agent_b = "D: vystoupili"; kind = "lidi" })

  (* Konečná E: ti, co jedou v posledním úseku leg_DE, všichni vystoupí *)
  let terminal_e :
      (bus * leg_DE, vystoupili * zast_E, lidi * counted) agent_eq proof =
    Axiom
      (PAgentEq
         {
           from_agent = "E: příjezd";
           to_agent = "E: vystoupili";
           entity = ("lidi", Counted);
         })

  (* Rovnice zastávek *)
  let b_out_diff, b_in_diff = stop_step ~stop_name:"B"
  let c_out_diff, c_in_diff = stop_step ~stop_name:"C"
  let d_out_diff, d_in_diff = stop_step ~stop_name:"D"

  (* Důkaz: čistý řetězec bez jediného EqualAgent mezi zastávkami! *)
  let theorem : (nastoupili * zast_C, lidi * counted) container proof =
    (* Dopředu: A -> B -> C *)
    let b_mid : (bus * mid_B, lidi * counted) container proof =
      a_dep -. b_out =: b_out_diff
    in
    let b_dep : (bus * leg_BC, lidi * counted) container proof =
      b_mid +. b_out *@ ratio_b =: b_in_diff
    in
    let c_mid : (bus * mid_C, lidi * counted) container proof =
      b_dep -. c_out =: c_out_diff
    in

    (* Dozadu: E -> D -> C *)
    let d_dep = e_out @= sym terminal_e in
    let d_mid : (bus * mid_D, lidi * counted) container proof =
      d_dep -. d_in =: d_in_diff
    in
    let c_dep : (bus * leg_CD, lidi * counted) container proof =
      d_mid +. d_in /@ ratio_d =: d_out_diff
    in

    (* Výsledek v C *)
    c_dep -- c_mid =: c_in_diff

  let env =
    Env.empty |> Env.bind_int a_dep 7 |> Env.bind_int b_out 2
    |> Env.bind_int c_out 4 |> Env.bind_int d_in 6 |> Env.bind_int e_out 13
    |> Env.bind_int ratio_b 2 |> Env.bind_int ratio_d 2

  let run () =
    print_endline
      "=== Autobus (Simplified: BusProblemClean, nastoupili C = 5 lidí) ===";
    print_deduction_tree theorem;
    assert_prop_str "BusProblemClean.theorem" theorem "C(C: nastoupili, lidi)";
    let res = Eval.verify ~strict:true ~expected:5.0 env theorem in
    Eval.print_result res;
    assert_verified "BusProblemClean.theorem" ~expected:5.0 res
end

(* 3. Typestates verze: indexované stavy zastávek ('s next) a fází (arrived/after_out/departed) *)
module BusTypestates = struct
  type lidi
  type nastoupili and vystoupili
  type ('stop, 'phase) bus
  type arrived and after_out and departed
  type 's next

  (* Vnitřní pomocné axiomy pro přechody na libovolné zastávce 's *)
  let out_rel name :
      ( ('s, arrived) bus,
        ('s, after_out) bus,
        vystoupili * 's,
        lidi * counted )
      comp_diff
      proof =
    Axiom
      (PCompDiff
         {
           minuend = name ^ ": příjezd";
           subtrahend = name ^ ": po výstupu";
           diff = name ^ ": vystoupili";
           entity = ("lidi", Counted);
         })

  let in_rel name :
      ( ('s, departed) bus,
        ('s, after_out) bus,
        nastoupili * 's,
        lidi * counted )
      comp_diff
      proof =
    Axiom
      (PCompDiff
         {
           minuend = name ^ ": odjezd";
           subtrahend = name ^ ": po výstupu";
           diff = name ^ ": nastoupili";
           entity = ("lidi", Counted);
         })

  let road_rel from_s to_s :
      (('s, departed) bus, ('s next, arrived) bus, lidi * counted) agent_eq proof
      =
    Axiom
      (PAgentEq
         {
           from_agent = from_s ^ ": odjezd";
           to_agent = to_s ^ ": příjezd";
           entity = ("lidi", Counted);
         })

  (* === PŘECHODY DOPŘEDU (arrived -> after_out -> departed -> next arrived) === *)
  let exit name out_cnt bus_arr = bus_arr -. out_cnt =: out_rel name
  let board name in_cnt bus_mid = bus_mid +. in_cnt =: in_rel name
  let drive from_s to_s bus_dep = bus_dep @= road_rel from_s to_s

  (* === PŘECHODY DOZADU (next arrived -> departed -> after_out -> arrived) === *)
  let drive_back from_s to_s bus_arr = bus_arr @= sym (road_rel from_s to_s)
  let unboard name in_cnt bus_dep = bus_dep -. in_cnt =: in_rel name
  let unexit name out_cnt bus_mid = bus_mid +. out_cnt =: out_rel name

  (* Finální dotaz: rozdíl mezi odjezdem a stavem po výstupu = nastoupili *)
  let count_boarded name bus_dep bus_mid = bus_dep -- bus_mid =: in_rel name
end

module BusSolution = struct
  open BusTypestates

  type s_A
  type s_B = s_A next
  type s_C = s_B next
  type s_D = s_C next
  type s_E = s_D next

  (* Axiomy ze zadání *)
  let a_dep : ((s_A, departed) bus, lidi * counted) container proof =
    Axiom (PContainer { agent = "A: odjezd"; entity = ("lidi", Counted) })

  let b_out : (vystoupili * s_B, lidi * counted) container proof =
    Axiom (PContainer { agent = "B: vystoupili"; entity = ("lidi", Counted) })

  let c_out : (vystoupili * s_C, lidi * counted) container proof =
    Axiom (PContainer { agent = "C: vystoupili"; entity = ("lidi", Counted) })

  let d_in : (nastoupili * s_D, lidi * counted) container proof =
    Axiom (PContainer { agent = "D: nastoupili"; entity = ("lidi", Counted) })

  let e_out : (vystoupili * s_E, lidi * counted) container proof =
    Axiom (PContainer { agent = "E: vystoupili"; entity = ("lidi", Counted) })

  let ratio_b : (nastoupili * s_B, vystoupili * s_B, lidi) comp_ratio proof =
    Axiom
      (PCompRatio
         { agent_a = "B: nastoupili"; agent_b = "B: vystoupili"; kind = "lidi" })

  let ratio_d : (nastoupili * s_D, vystoupili * s_D, lidi) comp_ratio proof =
    Axiom
      (PCompRatio
         { agent_a = "D: nastoupili"; agent_b = "D: vystoupili"; kind = "lidi" })

  let terminal_e :
      ((s_E, arrived) bus, vystoupili * s_E, lidi * counted) agent_eq proof =
    Axiom
      (PAgentEq
         {
           from_agent = "E: příjezd";
           to_agent = "E: vystoupili";
           entity = ("lidi", Counted);
         })

  (* DŮKAZ *)
  let theorem : (nastoupili * s_C, lidi * counted) container proof =
    let b_in = b_out *@ ratio_b in
    let d_out = d_in /@ ratio_d in

    (* 1. Jízda dopředu: A -> B -> C (po výstupu) *)
    let c_mid =
      a_dep
      |> drive "A" "B"
      |> exit "B" b_out
      |> board "B" b_in
      |> drive "B" "C"
      |> exit "C" c_out
    in

    (* 2. Jízda dozadu: E -> D -> C (odjezd) *)
    let c_dep =
      e_out @= sym terminal_e
      |> drive_back "D" "E"
      |> unboard "D" d_in
      |> unexit "D" d_out
      |> drive_back "C" "D"
    in

    (* 3. Kolik nastoupilo v C? *)
    count_boarded "C" c_dep c_mid

  let env =
    Env.empty |> Env.bind_int a_dep 7 |> Env.bind_int b_out 2
    |> Env.bind_int c_out 4 |> Env.bind_int d_in 6 |> Env.bind_int e_out 13
    |> Env.bind_int ratio_b 2 |> Env.bind_int ratio_d 2

  let run () =
    print_endline
      "=== Autobus (Typestates: BusSolution, nastoupili C = 5 lidí) ===";
    print_deduction_tree theorem;
    assert_prop_str "BusSolution.theorem" theorem "C(C: nastoupili, lidi)";
    let res = Eval.verify ~strict:true ~expected:5.0 env theorem in
    Eval.print_result res;
    assert_verified "BusSolution.theorem" ~expected:5.0 res
end

let () =
  BusProblem.run ();
  BusProblemClean.run ();
  BusSolution.run ();
  assert_metrics "BusProblem.theorem" BusProblem.theorem ~expected_depth:7
    ~expected_width:20;
  assert_metrics "BusProblemClean.theorem" BusProblemClean.theorem
    ~expected_depth:5 ~expected_width:16;
  assert_metrics "BusSolution.theorem" BusSolution.theorem ~expected_depth:7
    ~expected_width:20;
  print_endline "All autobus my-eval tests passed!"
