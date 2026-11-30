---
title: Barevný rozpad výpočtu
sidebar: true
pager: false
footer: false
toc: false
style: /assets/css/color-expression.css
titleFormat: extractPath
---

```js
import mdPlus from "../utils/md-utils.js";
import { parseQuiz } from '../utils/quiz-parser.js';
import { normalizeImageUrlsToAbsoluteUrls } from "../utils/quiz-string-utils.js";

import * as dragology from "npm:dragology@0.2.0";
import * as immer from "npm:immer@11.2.9";
import * as ReactDOM from "npm:react-dom";
import htm from "npm:htm";
import { amb, produceAmb, fail } from "../utils/amb.js";
import { ChangeEvent, useEffect, useRef, useState } from "npm:react";
import { getAtPath, mapDeduceTree, infer, deduceEx, computeTreeDepth, inference } from "../utils/drag.utils.js";
import { jsonToMarkdownTree, convertToSimplifiedColorifySupportedTree, colorifyDeduceTree, computeTreeMetrics, formatPredicate   } from '../utils/deduce-utils.js';

const param = dragology.param;
const jsx2 = htm.bind(React.createElement);
function translate(...args) {
  const { x, y } = dragology.Vec2(...args);
  return `translate(${x},${y}) `; // end in space
}


const wordProblemsModule = await import(`../${observable.params.source}/word-problems.js`);
const wordProblems = wordProblemsModule.default;

const metadata = await FileAttachment(`../${observable.params.source}/${observable.params.code}/key.json`).json();
const rawContentData = await FileAttachment(`../${observable.params.source}/${observable.params.code}/index.md`).text();
const rawContent = normalizeImageUrlsToAbsoluteUrls(rawContentData, [`../${observable.params.source}/${observable.params.code}`])
const code = observable.params.code;
const quiz = parseQuiz(rawContent);
const ids = quiz.questions.map(d => d.id);

function highlightVariable(event,variable, color) {
  event.stopPropagation();
  const target = event.target.closest('li');
 
  // Remove previous highlights
  document
    .querySelectorAll(".eq-highlight")
    .forEach(el => {
      el.classList.remove("eq-highlight");
    });

  if (target){
    target.classList.add('eq-highlight')
  }
  document
    .querySelectorAll(".eq-highlight-colorbox")
    .forEach(el => {
      el.classList.remove("eq-highlight-colorbox" ,"md-colorify");
    });

  // Highlight matching variables
  document
    .querySelectorAll(
      `[data-var="${CSS.escape(variable)}"]`
    )
    .forEach(el => {
      el.classList.add("eq-highlight",color);

      // Find the first .colorbox inside this variable
      const colorbox = el.querySelector(".fcolorbox");

      if (colorbox) {
        colorbox.classList.add("eq-highlight-colorbox","md-colorify", color);        
      }
    });
}
window.highlightVariable = highlightVariable;


```


```jsx
  const TILE_SIZE = 50;
  const TILE_GAP = 8;
  const ROW_PADDING = 8;
  const GRIP_WIDTH = 16;
  const GRIP_PADDING = 2;


function Workplace(props){  
  const colorMap = new Map();
  const nodeMap = new Map();
  const treeDepth = computeTreeDepth(props.tree);
  const rows = {
    rows: [{
      ...mapDeduceTree(props.tree, nodeMap, colorMap),
      x: 0,
      y: 10
    }]
  };

  const [state, setState] = useState(rows);

  const preFinalTree = state.rows.length === 1 ? deduceEx(state.rows[0]): null;
  
  const rowHeight = TILE_SIZE + (ROW_PADDING * 2) * treeDepth;
  const colorContext = [...colorMap.entries()].reduce((out, [key,value]) => {
    out[value] = (out[value] ?? []).concat(key)
    return out;
  }, {})
  const {depth} = computeTreeMetrics(preFinalTree);
  const hackedDTree = convertToSimplifiedColorifySupportedTree(preFinalTree);  
  const finalTree = hackedDTree != null ? colorifyDeduceTree(hackedDTree,{maxDepth: depth, axioms: true, deductions: true}).deductionTree : preFinalTree;
  if (finalTree.context?.colors != null){
    finalTree.context.colors = colorContext;
  }
  if (finalTree.context?.bgColors != null){
    finalTree.context.bgColors = null;
  }
  // console.log(colorContext, finalTree.context);

  return (<div>
    <dragology.DraggableRenderer
      draggable={draggable}
      state={state}
      onDropState={(s) => {
        setState(s)
      }}
      width={width}
      height={rowHeight} />
      {finalTree !=null 
        ? <div>            
            <div dangerouslySetInnerHTML={{ __html: mdPlus.renderToString(formatPredicate(inference(preFinalTree))) }} /> 
            <div dangerouslySetInnerHTML={{ __html: mdPlus.renderToString(jsonToMarkdownTree(finalTree, 0, {bgColors: colorContext}).join("")) }} /> 
          </div>
        : <div>ERROR</div>
      }
    </div>)
}

function draggable({ state, d, draggedId }){
  

  function renderItem(
    item,
    itemsPath,
    idx
  ) {
    const draglogyOnDrag = () => {
      // Remove item from current location
      const stateWithout = immer.produce(state, (draft) => {
        const items = getAtPath(draft, itemsPath);
        items.splice(idx, 1);
      });

      // Generate states for all possible placements
      const statesSnapped = produceAmb(stateWithout, (draft) => {
        let row = amb(draft.rows);
        while (true) {
          if (amb([true, false])) break;
          row = amb(row.items.filter((i) => i.type === "row"));
        }
        const insertIdx = amb(_.range(row.items.length + 1))
        row.items.splice(insertIdx, 0, item);

        const result = infer(draft.rows[0])
        if (result.predicate == null) fail();

      });

      //Create backdrop state for floating mode
      // const stateAsTopRow = immer.produce(stateWithout, (draft) => {
      //   if (item.type === "tile") {
      //     const newRowId = "row-" + Math.random().toString(36).slice(2);
      //     const newRowColor = "white"
      //     draft.rows.push({
      //       type: "row",
      //       id: newRowId,
      //       items: [item],
      //       color: newRowColor,
      //       x: 0,
      //       y: 0,
      //     });
      //   } else {
      //     draft.rows.push({ ...item, x: 0, y: 0 });
      //   }
      // });

      return d
        .closest(statesSnapped)
        .withFloating()
        // .whenFar(
        //   d.vary(stateAsTopRow, [
        //     param("rows", stateAsTopRow.rows.length - 1, "x"),
        //     param("rows", stateAsTopRow.rows.length - 1, "y"),
        //   ]),
        //   { gap: 60 },
        // );
    };

    const zIndex = draggedId === item.id && "/1";

    if (item.type === "tile") {
      const element = (
        <g
          id={item.id}
          dragologyZIndex={zIndex}
          dragologyOnDrag={draglogyOnDrag}
        >
          <rect
            x={0}
            y={0}
            width={TILE_SIZE}
            height={TILE_SIZE}
            stroke="#aaa"
            strokeWidth={1.5}
            fill={`color-mix(in oklab, ${item.color} 30%, transparent)`}
            rx={4}
          />
          <text            
            dominantBaseline="middle"     
            //alignmentBaseline="middle"       
            textAnchor="middle"
            fontSize={18}
            fontWeight="500"
            fill="#555"
          >
            {item.label.split("-").map((line, i, arr) => (
            <tspan
              x={TILE_SIZE / 2}
              y={TILE_SIZE / 2 + (i - (arr.length - 1) / 2) * 17}
      
            >
              {line.slice(0,6)}
            </tspan>
          ))}
          </text>
        </g>
      );
      return { width: TILE_SIZE, height: TILE_SIZE, element };
    } else {
      // Render children first to get their dimensions
      const children = item.items.map((child, childIdx) =>
        renderItem(
          child,
          [...itemsPath, idx, "items"],
          childIdx,
        ),
      );

      const rowHeight =
        Math.max(TILE_SIZE, ...children.map((c) => c.height)) + ROW_PADDING * 2;
      const itemsWidth =
        _.sum(children.map((c) => c.width)) + TILE_GAP * (children.length - 1);
      const rowWidth = GRIP_WIDTH + GRIP_PADDING + itemsWidth + ROW_PADDING * 2;

      let xOffset = GRIP_WIDTH + GRIP_PADDING + ROW_PADDING;

      const element = (
        <g
          id={item.id}
          dragologyZIndex={zIndex}
          dragologyOnDrag={draglogyOnDrag}
        >
          <rect
            width={rowWidth}
            height={rowHeight}
            fill={item.color}
            stroke="#aaa"
            strokeWidth={1.5}
            rx={6}
          />
          {/* Grip dots */}
          <g opacity={0.35}>
            {[0, 1, 2].map((i) =>
              [0, 1].map((j) => (
                <circle
                  cx={GRIP_WIDTH / 2 + 8 * j}
                  cy={rowHeight / 2 + (i - 1) * 8}
                  r={1.5}
                  fill="#333"
                />
              )),
            )}
          </g>
          {children.map((child, childIdx) => {
            const childX = xOffset;
            xOffset += child.width + TILE_GAP;
            return (
              <g
                id={`${item.id}-slot-${childIdx}`}
                transform={translate(childX, ROW_PADDING)}
              >
                {child.element}
              </g>
            );
          })}
        </g>
      );
      return { width: rowWidth, height: rowHeight, element };
    }
  }

  return (
    <g>
      {state.rows.map((row, rowIdx) => (
        <g id={`row-slot-${rowIdx}`} transform={translate(row)}>
          {renderItem(row, ["rows"], rowIdx).element}
        </g>
      ))}
    </g>
  );
};

```

```js

const wordProblem = wordProblems[code];

const valuesMap = ids.map(id => {
  const values = (wordProblem?.[id] != null)
    ? [[id, wordProblem[id]]]
    : [1, 2, 3, 4]
      .map(i => `${id}.${i}`)
      .map(subId => wordProblem?.[subId])
      .filter(Boolean)
      .map((d, index) => [`${id}.${index + 1}`, d])
  return {id,values}
}).filter(({values}) => values.length > 0)

display(html`<div class="grid grid-cols-1" style="grid-auto-rows: auto;">
  ${valuesMap
    .map(({id,values}, i) => {
    return html`<div>
        <div style="padding: 5px">${mdPlus.unsafe(quiz.content([id], { ids, render: 'content' }))}</div>        
        <div class="v-stack v-stack--m">${values               
        .map(([key, value]) => {       
            const node = document.createElement("SPAN");
            const root = ReactDOM.createRoot(node);
            // root.render(<>Hello, <i>{name || "anonymous"}</i>!</>);
            root.render(jsx2`<${Workplace}
              tree=${value.deductionTree}
            />`)
            return html`<div><h3>Úloha ${key}</h3>
            <div>${node}</div>`
        })}</div>
    </div>`
     })}
</div>`)
```

