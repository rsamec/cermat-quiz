---
title: Rozhodovačka
sidebar: true
pager: false
footer: false
toc: false
style: /assets/css/chat-stepper.css
titleFormat: extractPath
---

```js

import mdPlus from "../utils/md-utils.js";
import { parseQuiz } from '../utils/quiz-parser.js';
import { convertTree, getAllLeafsWithAncestors } from '../utils/parse-utils.js';
import { renderChatStepper } from '../utils/deduce-chat.js';
import { signal, computed } from '@preact/signals-core';
import { html as rhtml } from '../utils/reactive-htl.js';
import { normalizeImageUrlsToAbsoluteUrls } from "../utils/quiz-string-utils.js";


const wordProblemsModule = await import(`../${observable.params.source}/word-problems.js`);
const wordProblems = wordProblemsModule.default;

const metadata = await FileAttachment(`../${observable.params.source}/${observable.params.code}/key.json`).json();
const rawContentData = await FileAttachment(`../${observable.params.source}/${observable.params.code}/index.md`).text();
const rawContent = normalizeImageUrlsToAbsoluteUrls(rawContentData, [`../${observable.params.source}/${observable.params.code}`])

const code = observable.params.code;
const leafs = getAllLeafsWithAncestors(convertTree(metadata));
const metadataMap = new Map(leafs.map(d => [d.leaf.data.id, d.leaf.data.node]));
const quiz = parseQuiz(rawContent);

const ids = quiz.questions.map(d => d.id);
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

```

```js
display(html`<div class="grid grid-cols-4" style="grid-auto-rows: auto;">
  ${valuesMap.map(({id,values}, i) => html`<div role="tabpanel">
      <div style="padding: 5px">${mdPlus.unsafe(quiz.content([id], { ids, render: 'content' }))}</div>
     <div class="v-stack v-stack--m">${values.map(([key, value]) => {
          const toggle = signal(false)
          return rhtml`<details class="chat-stepper" open><summary><div class="h-stack h-stack--m h-stack-items--center" style="display:inline-flex"><span class="badge">Řešení úloha ${key}</span><button onclick=${() =>toggle.value = !toggle.value} }><i class="fa-solid fa-arrows-rotate"></i></button></div></summary><div>${computed(() => toggle.value ? renderChatStepper(value.deductionTree):renderChatStepper(value.deductionTree))}</div></details>`
    })}</div>
     </div>`)}
</div>`)
```

