import argparse
import json
import os
import re
import subprocess
import sys
import tempfile
import logfire
from opentelemetry.exporter.otlp.proto.http.trace_exporter import OTLPSpanExporter
from opentelemetry.sdk.trace.export import SimpleSpanProcessor
from pydantic import BaseModel, Field
from pydantic_ai import Agent, ModelRetry, RunContext

_otlp_base = os.environ.get("OTEL_EXPORTER_OTLP_ENDPOINT", "http://localhost:4318").rstrip("/")
_otlp_traces_endpoint = (
    _otlp_base if _otlp_base.endswith("/v1/traces") else f"{_otlp_base}/v1/traces"
)

logfire.configure(
    service_name="ocaml-llm-solver",
    send_to_logfire="if-token-present",
    console=False,
    additional_span_processors=[
        SimpleSpanProcessor(OTLPSpanExporter(endpoint=_otlp_traces_endpoint))
    ],
)
logfire.instrument_pydantic_ai(include_content=True)

custom_quiz_description = """You will be given math quiz with questions. The quiz format is markdown text.
            Each question is identified by markdown headings. Some question can have sub questions.
            - # heading is root questions - question id is identified by format # {number}
            - ## heading is sub question - question id is identified by format ## {number}.{number}"""

custom_quiz = """VÝCHOZÍ TEXT K ÚLOZE 4 
===
> Na začátku ledna dostal Adam kapesné 1 000 korun a utrácel z něj denně stejnou částku. 
> Celé kapesné tak utratil již za 20 dní. 
> 
> Bořek dostal na začátku ledna kapesné 700 korun a kupoval si z něj každý den pouze noviny, 
> a to vždy za stejnou cenu. 
> 
> Po 12 dnech od začátku ledna zbývala z kapesného oběma chlapcům stejná částka. 
> 
> (*CZVV*) 
# 4 Vypočtěte, 
## 4.1 kolik korun zbývalo Adamovi z kapesného po 12 dnech od začátku ledna, 
## 4.2 za kolik dnů od začátku ledna utratil Bořek celé své kapesné. 
 
VÝCHOZÍ TEXT A OBRÁZEK K ÚLOZE 5 
===
> Na papírové ruličce je navinuta stuha delší než 9 m. Na volném konci stuhy je bílý proužek 
> délky 6 cm, následuje červený proužek délky 6 cm a dále se tyto proužky pravidelně střídají. 
> 
> Od volného konce jsme odměřili a odstřihli část stuhy délky 170 cm na pomlázku. 
> 
> ![alt text](image-1.png)
> 
> (*CZVV*) 
# 5 Určete, 
## 5.1 kolik **červených** proužků je na odstřižené části stuhy na pomlázku, 
## 5.2 kolik cm měří první necelý proužek na volném konci stuhy **navinuté na ruličce** po odstřižení části stuhy na pomlázku.

VÝCHOZÍ TEXT K ÚLOZE 7 
===

> Na parkovišti je přesně 105 parkovacích míst pro osobní auta.\
> Zaparkuje-li na parkovišti autobus, obsadí vždy 4 parkovací místa pro osobní auta.
> 
> (Parkoviště tedy zcela zaplní např. 101 osobních aut a jeden autobus.) 
> 
> (*CZVV*) 

# 7 
## 7.1 Na zcela zaplněném parkovišti je počet osobních aut stejný jako počet autobusů. 
**Vypočtěte, kolik je na parkovišti osobních aut.**
## 7.2 Na zcela zaplněném parkovišti je osobních aut o čtvrtinu více než autobusů. 
**Vypočtěte, kolik je na parkovišti autobusů.**"""

# Ground-truth answers kept strictly server-side (NEVER sent to the LLM)
EXPECTED_ANSWERS: dict[str, float] = {
    "4.1": 400.0,
    "4.2": 28.0,
    "5.1": 14.0,
    "5.2": 4.0,
    "7.1": 21.0,
    "7.2": 20.0,
}

# Parse args
parser = argparse.ArgumentParser(description="Example CLI")
parser.add_argument("--code", type=str)
args = parser.parse_args()
code = args.code


DEDUCTION_DIR = os.path.abspath("./deduction")
INSTALL_LIB_DIR = os.path.join(DEDUCTION_DIR, "_build", "install", "default", "lib")
MY_DEDUCE_MLI = os.path.join(DEDUCTION_DIR, "my-deduce", "my-deduce.mli")
MY_EVAL_ENV_MLI = os.path.join(DEDUCTION_DIR, "my-eval", "env.mli")
MY_EVAL_EVAL_MLI = os.path.join(DEDUCTION_DIR, "my-eval", "eval.mli")

# Harness compiled alongside generated.ml to execute My_eval.Eval.eval_packed
# and emit structured JSON without letting the LLM forge results.
HARNESS_ML = r"""
let json_escape s =
  let buf = Buffer.create (String.length s) in
  String.iter
    (function
      | '"' -> Buffer.add_string buf "\\\""
      | '\\' -> Buffer.add_string buf "\\\\"
      | '\n' -> Buffer.add_string buf "\\n"
      | '\r' -> Buffer.add_string buf "\\r"
      | '\t' -> Buffer.add_string buf "\\t"
      | c -> Buffer.add_char buf c)
    s;
  Buffer.contents buf

let () =
  let sols : (string * My_eval.Env.t * My_eval.Eval.packed_proof) list =
    Generated.solutions
  in
  print_string "[";
  List.iteri
    (fun i (qid, env, packed) ->
      if i > 0 then print_string ",";
      let res = My_eval.Eval.eval_packed ~strict:true env packed in
      let status_str, err_msg =
        match res.status with
        | My_eval.Eval.Verified -> ("VERIFIED", "")
        | My_eval.Eval.Failed msg -> ("FAILED", msg)
        | My_eval.Eval.Unknown -> ("UNKNOWN", "solver returned unknown")
      in
      let val_json =
        match res.value with
        | Some v -> Printf.sprintf "%.12g" v
        | None -> "null"
      in
      let trace = Format.asprintf "%a" My_eval.Eval.pp_result res in
      Printf.printf
        "{\"id\":\"%s\",\"status\":\"%s\",\"error\":\"%s\",\"value\":%s,\"trace\":\"%s\"}"
        (json_escape qid) status_str (json_escape err_msg) val_json
        (json_escape trace))
    sols;
  print_endline "]"
"""


class QuestionSolution(BaseModel):
    question_id: str = Field(
        description="Question or sub-question ID"
    )
    given_values: str = Field(
        description="Given numerical values and facts from the problem statement."
    )
    reasoning: str = Field(
        description="Clear step-by-step mathematical reasoning and intermediate calculations."
    )
    answer: str = Field(
        description="Final numerical answer (with units if applicable)."
    )


class MathSolutions(BaseModel):
    solutions: list[QuestionSolution] = Field(
        description="Text solutions for every question and sub-question in the quiz."
    )


class OcamlFile(BaseModel):
    code: str = Field(
        description=(
            "Valid OCaml (.ml) source code using My_deduce and My_eval, "
            "exporting `val solutions : (string * My_eval.Env.t * My_eval.Eval.packed_proof) list`."
        )
    )


# Step 1 agent: pure mathematical text solver (no dependency on My_deduce or My_eval)
math_agent = Agent(
    "openai:gpt-6.2-sol",
    output_type=MathSolutions,
    retries=3,
    system_prompt=(
        "You are an expert mathematics tutor. "
        "Given a math quiz in markdown format, solve every question and sub-question clearly in text. "
        "For each question, list the given values from the problem statement, show step-by-step "
        "mathematical reasoning and calculations, and state the final answer."
    ),
)

# Step 2 agent: OCaml deduction-tree code generator with built-in retry reflection
agent = Agent(
    "openai:gpt-6.2-sol",  # "anthropic:claude-3-7-sonnet-latest"
    output_type=OcamlFile,
    retries=5,
    system_prompt=(
        "You are an expert OCaml programmer. "
        "Generate a single standalone .ml file that uses ONLY the OCaml standard library, "
        "the My_deduce library (My_deduce.Predicates, My_deduce.Witness, My_deduce.Rules), "
        "and the My_eval library (My_eval.Env, My_eval.Eval). "
        "Do NOT hardcode answers; construct the formal deduction tree in My_deduce and bind only the problem's "
        "given axiom values in My_eval.Env."
        "Export `let solutions : (string * My_eval.Env.t * My_eval.Eval.packed_proof) list` at top level. "
        "Output raw valid OCaml code."
    ),
)


def _ocaml_env() -> dict[str, str]:
    env = os.environ.copy()
    existing = env.get("OCAMLPATH", "")
    env["OCAMLPATH"] = f"{INSTALL_LIB_DIR}:{existing}" if existing else INSTALL_LIB_DIR
    return env


# Compile-time capability restriction: shadowed over `generated.ml` via `-open Safe_stdlib`
SAFE_STDLIB_ML = """
module Stdlib = struct end
module Sys = struct end
module Unix = struct end
module Obj = struct end
module Marshal = struct end
module Filename = struct end
module In_channel = struct end
module Out_channel = struct end
let open_in = ()
let open_in_bin = ()
let open_in_gen = ()
let open_out = ()
let open_out_bin = ()
let open_out_gen = ()
let close_in = ()
let close_out = ()
let stdin = ()
let stdout = ()
let stderr = ()
"""

FORBIDDEN_PATTERNS: list[tuple[str, str]] = [
    (r"\bexternal\b", "C FFI (`external`) is forbidden"),
    (r"\bObj\b", "Unsafe `Obj` module is forbidden"),
    (r"\bSys\b", "`Sys` module is forbidden"),
    (r"\bUnix\b", "`Unix` module is forbidden"),
    (r"\bMarshal\b", "`Marshal` module is forbidden"),
    (r"\bFilename\b", "`Filename` module is forbidden"),
    (r"\b(?:In|Out)_channel\b", "`In_channel`/`Out_channel` are forbidden"),
    (r"\bopen_(?:in|out)(?:_bin|_gen)?\b", "File I/O (`open_in`/`open_out`) is forbidden"),
    (r"\bStdlib\.", "Explicit `Stdlib.` qualification is forbidden"),
]


def _check_safe_ocaml_source(code: str) -> None:
    """Reject dangerous OCaml primitives before compilation."""
    violations = [msg for pat, msg in FORBIDDEN_PATTERNS if re.search(pat, code)]
    if violations:
        raise ModelRetry(
            "Security check failed — forbidden OCaml constructs detected:\n- "
            + "\n- ".join(violations)
            + "\nUse only pure computations with `My_deduce` and `My_eval`."
        )


@agent.output_validator
def validate_and_evaluate(ctx: RunContext[None], result: OcamlFile) -> OcamlFile:
    """Two-step verification:
    1. Static safety check + type-checked OCaml compilation with Safe_stdlib.
    2. Execute & assert computed values via my-eval (smtml + Alt-Ergo).
    """
    attempt = ctx.retry + 1
    print(
        f"[validate_and_evaluate] attempt {attempt} (retry={ctx.retry})",
        file=sys.stderr,
        flush=True,
    )
    with logfire.span(
        "validate_and_evaluate", retry=ctx.retry, attempt=attempt, code_len=len(result.code)
    ):
        with logfire.span("step_0_static_safety_check"):
            _check_safe_ocaml_source(result.code)

        with tempfile.TemporaryDirectory() as tmpdir:
            safe_path = os.path.join(tmpdir, "safe_stdlib.ml")
            gen_path = os.path.join(tmpdir, "generated.ml")
            gen_cmx = os.path.join(tmpdir, "generated.cmx")
            harness_path = os.path.join(tmpdir, "harness.ml")
            exe_path = os.path.join(tmpdir, "generated.exe")

            with open(safe_path, "w", encoding="utf-8") as f:
                f.write(SAFE_STDLIB_ML)
            with open(gen_path, "w", encoding="utf-8") as f:
                f.write(result.code)
            with open(harness_path, "w", encoding="utf-8") as f:
                f.write(HARNESS_ML)

            env = _ocaml_env()

            # Step 1a: Compile Safe_stdlib
            safe_proc = subprocess.run(
                ["ocamlfind", "ocamlopt", "-c", safe_path],
                cwd=tmpdir,
                env=env,
                capture_output=True,
                text=True,
                timeout=15,
            )
            if safe_proc.returncode != 0:
                raise RuntimeError(f"Failed to compile Safe_stdlib: {safe_proc.stderr}")

            # Step 1b: Compile generated.ml with `-open Safe_stdlib` (restricts capabilities)
            with logfire.span("step_1_ocaml_compile") as compile_span:
                try:
                    gen_proc = subprocess.run(
                        [
                            "ocamlfind",
                            "ocamlopt",
                            "-package",
                            "my-deduce,my-eval",
                            "-I",
                            tmpdir,
                            "-open",
                            "Safe_stdlib",
                            "-c",
                            gen_path,
                        ],
                        cwd=tmpdir,
                        env=env,
                        capture_output=True,
                        text=True,
                        timeout=30,
                    )
                except subprocess.TimeoutExpired as exc:
                    logfire.warn("OCaml compilation timed out", timeout=exc.timeout)
                    raise ModelRetry(
                        f"Step 1 (OCaml compilation) timed out after {exc.timeout}s. "
                        "Simplify the generated OCaml code."
                    ) from exc
                compile_span.set_attribute("returncode", gen_proc.returncode)
                if gen_proc.returncode != 0:
                    logfire.warn(
                        "OCaml compilation failed",
                        stderr=gen_proc.stderr,
                    )
                    raise ModelRetry(
                        f"Step 1 (OCaml compilation) failed:\n{gen_proc.stderr}\n"
                        "Fix all type, module, and syntax errors in the .ml file. "
                        "Ensure `solutions : (string * My_eval.Env.t * My_eval.Eval.packed_proof) list` is exported."
                    )

            # Step 1c: Compile harness.ml and link everything
            with logfire.span("step_1_ocaml_link") as link_span:
                try:
                    link_proc = subprocess.run(
                        [
                            "ocamlfind",
                            "ocamlopt",
                            "-package",
                            "my-deduce,my-eval",
                            "-linkpkg",
                            "-I",
                            tmpdir,
                            os.path.join(tmpdir, "safe_stdlib.cmx"),
                            gen_cmx,
                            harness_path,
                            "-o",
                            exe_path,
                        ],
                        cwd=tmpdir,
                        env=env,
                        capture_output=True,
                        text=True,
                        timeout=30,
                    )
                except subprocess.TimeoutExpired as exc:
                    logfire.warn("OCaml linking timed out", timeout=exc.timeout)
                    raise ModelRetry(
                        f"Step 1 (OCaml linking) timed out after {exc.timeout}s. "
                        "Simplify the generated OCaml code."
                    ) from exc
                link_span.set_attribute("returncode", link_proc.returncode)
                if link_proc.returncode != 0:
                    logfire.warn("OCaml linking failed", stderr=link_proc.stderr)
                    raise ModelRetry(
                        f"Step 1 (OCaml linking) failed:\n{link_proc.stderr}\n"
                        "Ensure `solutions : (string * My_eval.Env.t * My_eval.Eval.packed_proof) list` is exported."
                    )

            # Step 2: Execute & Assert using my-eval (Alt-Ergo)
            with logfire.span("step_2_my_eval_smtml") as eval_span:
                try:
                    exec_proc = subprocess.run(
                        [exe_path],
                        env={"PATH": "/usr/bin:/bin"},
                        capture_output=True,
                        text=True,
                        timeout=20,
                    )
                except subprocess.TimeoutExpired as exc:
                    logfire.warn("my-eval execution timed out", timeout=exc.timeout)
                    raise ModelRetry(
                        f"Step 2 (my-eval execution) timed out after {exc.timeout}s. "
                        "Simplify the deduction tree or avoid expensive SMT queries."
                    ) from exc
                eval_span.set_attribute("returncode", exec_proc.returncode)

                if exec_proc.returncode != 0:
                    logfire.error(
                        "my-eval execution crashed",
                        returncode=exec_proc.returncode,
                        stderr=exec_proc.stderr,
                        stdout=exec_proc.stdout,
                    )
                    raise ModelRetry(
                        f"Step 2 (my-eval execution) crashed with exit code {exec_proc.returncode}:\n"
                        f"{exec_proc.stderr}\n{exec_proc.stdout}\n"
                        "Check that all axioms in the deduction tree are bound in My_eval.Env."
                    )

                try:
                    outputs = json.loads(exec_proc.stdout)
                except json.JSONDecodeError as exc:
                    logfire.error(
                        "my-eval produced invalid JSON",
                        error=str(exc),
                        stdout=exec_proc.stdout,
                    )
                    raise ModelRetry(
                        f"Step 2 (my-eval execution) produced invalid output ({exc}):\n"
                        f"{exec_proc.stdout}\n"
                        "Do not print extra text to stdout; only export `solutions`."
                    )

                if not isinstance(outputs, list):
                    raise ModelRetry(
                        "Step 2 (my-eval execution) returned unexpected JSON structure. "
                        "Do not print extra text to stdout; only export `solutions`."
                    )

                by_id = {entry["id"]: entry for entry in outputs if isinstance(entry, dict) and "id" in entry}
                errors: list[str] = []

                for qid, expected_val in EXPECTED_ANSWERS.items():
                    if qid not in by_id:
                        logfire.warn("Question missing from solutions", qid=qid)
                        errors.append(f"Question {qid!r} is missing from `solutions`.")
                        continue

                    entry = by_id[qid]
                    status = entry.get("status")
                    val = entry.get("value")
                    trace = entry.get("trace", "")

                    logfire.info(
                        "my-eval question result",
                        qid=qid,
                        status=status,
                        value=val,
                        error=entry.get("error", ""),
                        trace=trace,
                    )

                    if status != "VERIFIED":
                        errors.append(
                            f"Question {qid!r} failed SMT verification (status={status}, "
                            f"error={entry.get('error', '')}).\nTrace:\n{trace}"
                        )
                        continue

                    if val is None or abs(float(val) - expected_val) > 1e-4:
                        # Never reveal expected_val to the LLM
                        errors.append(
                            f"Question {qid!r} deduced an incorrect value ({val}). "
                            f"Re-check your deduction tree logic and axiom bindings.\nTrace:\n{trace}"
                        )

                if errors:
                    logfire.warn("Step 2 assertion failed", error_count=len(errors))
                    raise ModelRetry(
                        "Step 2 (my-eval verification & assertion) failed:\n\n"
                        + "\n\n".join(errors)
                    )

    return result


def _format_math_solutions(math_solutions: MathSolutions) -> str:
    """Format structured text solutions into a readable block for the code-generation prompt."""
    parts: list[str] = []
    for sol in math_solutions.solutions:
        parts.append(
            f"### Question {sol.question_id}\n"
            f"- Given values: {sol.given_values}\n"
            f"- Reasoning:\n{sol.reasoning}\n"
            f"- Final answer: {sol.answer}"
        )
    return "\n\n".join(parts)


# --- Run the Agents ---
if __name__ == "__main__":
    math_prompt = f"""
    Quiz format description:
        {custom_quiz_description}

    Quiz{f" (code: {code})" if code else ""}:
        {custom_quiz}

    Your task is to solve all the quiz questions in clear text:
        - if there are sub-questions, solve every sub-question separately.
        - clearly identify the given values from the problem statement, each calculation step, and the final answer.
        - prefer the simplest, most direct mathematical solution.
    """

    with logfire.span("solve_quiz", code=code):
        with logfire.span("step_1_math_text_solutions", code=code):
            math_result = math_agent.run_sync(math_prompt)
            formatted_solutions = _format_math_solutions(math_result.output)

        with open(MY_DEDUCE_MLI, "r", encoding="utf-8") as f:
            lib_interface = f.read()
        with open(MY_EVAL_ENV_MLI, "r", encoding="utf-8") as f:
            eval_env_mli = f.read()
        with open(MY_EVAL_EVAL_MLI, "r", encoding="utf-8") as f:
            eval_eval_mli = f.read()

        code_prompt = f"""
    Quiz format description:
        {custom_quiz_description}

    Quiz{f" (code: {code})" if code else ""}:
        {custom_quiz}

    Text solutions to convert into formal OCaml deduction trees:
        {formatted_solutions}

    Your task is to convert the text solutions above into OCaml code using predicates and inference rules from `My_deduce` and evaluation via `My_eval`:
        - solve every question and sub-question from the text solutions.
        - translate each reasoning step into appropriate predicates and inference rules (prefer the simplest valid deduction tree; up to 3 variants if needed).

    Steps to do:
    1. Build a type-checked deduction tree for each question using `My_deduce`.
    2. Bind only the given axiom values from the problem statement using `My_eval.Env` (keeping evaluation separated from the deduction tree).
    3. Export a top-level list:
       `let solutions : (string * My_eval.Env.t * My_eval.Eval.packed_proof) list = [ ("7.1", env_7_1, My_eval.Eval.Packed tree_7_1); ... ]`
       (Note: `My_deduce.Predicates` defines `string_vec.(::)` which shadows OCaml list `[...]` syntax if opened globally; open `My_deduce` submodules inside a local module like `module Sol = struct ... end` and define `let solutions = [...]` outside it.)

    Do NOT print anything to stdout in your module; the verification harness will evaluate `solutions` with `My_eval.Eval.eval_packed ~strict:true`.

    Here is the signature of `My_deduce` (`my-deduce.mli`):
        ```ocaml
        {lib_interface}
        ```

    Here is the signature of `My_eval.Env`:
        ```ocaml
        {eval_env_mli}
        ```

    Here is the signature of `My_eval.Eval`:
        ```ocaml
        {eval_eval_mli}
        ```
    """

        with logfire.span("step_2_generate_ocaml_code", code=code):
            run_result = agent.run_sync(code_prompt)

    print(run_result.output.code)
