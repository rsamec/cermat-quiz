import _20250106 from './2026-01-06/index';
import _20250113 from './2026-01-13/index';
import _20250120 from './2026-01-20/index';
import _20250127 from './2026-01-27/index';
import _20250203 from './2026-02-03/index';
import _20250210 from './2026-02-10/index';
import _20250217 from './2026-02-17/index';
import _20260224 from './2026-02-24/index';
import _20260303 from './2026-03-03/index';
import _20260310 from './2026-03-10/index';
import _20260317 from './2026-03-17/index';
import _20260324 from './2026-03-24/index';
import _20260331 from './2026-03-31/index';
import _20260407 from './2026-04-07/index';
import _20261103 from './2026-11-03/index';

import { createLazyMap } from '../utils/deduce-utils';

//re export - due to static server rendering
export { inferenceRuleWithQuestion } from '../math/math-configure'
export { formatPredicate } from '../utils/deduce-utils';
export { formatSequencePattern } from '../components/math';

export default createLazyMap({  
  "2026-01-06": () => _20250106,
  "2026-01-13": () => _20250113,
  "2026-01-20": () => _20250120,
  "2026-01-27": () => _20250127,  
  "2026-02-03": () => _20250203,
  "2026-02-10": () => _20250210,
  "2026-02-17": () => _20250217,
  "2026-02-24": () => _20260224,
  "2026-03-03": () => _20260303,
  "2026-03-10": () => _20260310,
  "2026-03-17": () => _20260317,
  "2026-03-24": () => _20260324,
  "2026-03-31": () => _20260331,
  "2026-04-07": () => _20260407,
  "2026-11-03": () => _20261103,
})