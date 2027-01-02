# AI 학습 실험실

미로 탐색과 머신러닝 같은 AI 개념을 화면에서 직접 움직여 보는 실험 11개를 모은 웹앱입니다.

- 주소: https://emelmusekor.github.io/AIwebapp_260618/

## 실험

| 주소 뒤 | 내용 |
|---|---|
| `module/digit-recognition` | 손으로 쓴 숫자를 알아보는 신경망(784-128-10) |
| `module/small-network` | 은닉층과 학습률을 바꾸며 경계가 생기는 과정 보기 |
| `module/image-filter` | 3×3 필터(합성곱)로 윤곽 찾기 |
| `module/pathfinding` | 길 찾기(BFS, DFS, Dijkstra, A*) |
| `module/tic-tac-toe` | 틱택토에서 minimax가 앞을 내다보는 나뭇가지 |
| `module/linear-regression` | 회귀와 과적합 |
| `module/kmeans` | K-Means 군집 |
| `module/supervised-boundary` | KNN 결정경계 |
| `module/perceptron` | 단층 퍼셉트론 |
| `module/token-attention` | 토큰과 attention |
| `module/gridworld` | Q-learning |

## 숫자 인식 모델

MNIST 학습 그림 6만 장으로 배웠고, 8비트로 줄인 가중치의 시험 정확도는 98.86%(10,000장 가운데 9,886장)입니다. 가중치는 `app/public/models/digit-mlp.bin`(100KB), 다시 학습하는 스크립트는 `app/scripts/train_digit_mlp.py`입니다. MNIST는 Yann LeCun, Corinna Cortes, Christopher Burges가 공개한 손글씨 숫자 자료입니다.

## 파일

| 파일 | 내용 |
|---|---|
| `app/` | 웹앱(Vite, TypeScript) |
| `docs/02_planning/` | 제품 범위, 교육과정 전략, 개발 순서 |
| `docs/03_content_modules/` | 모듈별 학습 내용 |
| `docs/04_design_ux/`, `docs/05_dev_specs/` | 화면 설계와 개발 명세 |
| `docs/06_backlog_qa/` | 할 일과 완료 기준 |
| `docs/07_link_research/` | 참고한 사이트와 확인한 날짜 |
| `docs/01_agents/` | 작업 에이전트 역할 |
| `CLAUDE.md` | AI 에이전트가 먼저 읽는 작업 규칙 |

## 고치기

`app/` 폴더에서 `npm install`을 한 번 실행한 뒤 `npm run dev`로 엽니다. 계산 시험은 `npm test`입니다. main 브랜치에 올리면 GitHub Actions가 앱을 만들어 위 주소에 반영합니다.
