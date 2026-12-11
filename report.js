// 모의면접 결과 화면(PC 결과 화면과 휴대폰 결과 보기 페이지가 함께 사용)
// - renderReport(el, data): 결과를 그림
// - encodeReport(data) / decodeReport(text): 결과를 압축해 링크 주소(#r=...)에 담고 다시 풂
//   결과는 링크 주소 안에만 들어 있고, 어떤 서버에도 저장되지 않음.

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const SCORE_LABEL = { 3: '우수', 2: '보통', 1: '노력 필요' };

// AI 평가에서 뺀 항목(담당 선생님이 구두로 설명) - 링크에 없으면 이 목록을 보여 줌
const DEFAULT_TEACHER_ITEMS = [
  '면접실 입·퇴실 시 바른 자세와 밝은 인사를 했는가?',
  '단정한 복장과 깔끔한 용모를 갖추었는가?',
  '면접관과 적절한 시선(눈맞춤)을 맞추며 대화했는가?',
];

export function scoreSummary(scores) {
  const rated = scores.filter((s) => [1, 2, 3].includes(s.score));
  const total = rated.reduce((a, s) => a + s.score, 0);
  const max = rated.length * 3;
  const pct = max ? total / max : 0;
  const level = !max ? '평가 준비 중' : pct >= 0.85 ? '아주 잘했어요!' : pct >= 0.6 ? '잘했어요!' : '조금만 더 연습해요!';
  return { total, max, fullMax: scores.length * 3, rated: rated.length, pct, level };
}

function dots(score) {
  return [1, 2, 3].map((n) => `<i class="${n <= score ? 'on' : ''}"></i>`).join('');
}

export function renderReport(el, data) {
  const sum = scoreSummary(data.scores || []);
  const deg = Math.round(sum.pct * 360);
  const unrated = (data.scores || []).length - sum.rated;

  const areas = [...new Set((data.scores || []).map((s) => s.area))];
  const scoreRows = areas
    .map((area) => {
      const items = data.scores.filter((s) => s.area === area);
      return `<div class="r-area"><h4>${esc(area)}</h4>${items
        .map(
          (s) => `<div class="r-item">
            <div class="r-item-text">${esc(s.text)}${s.reason ? `<small>${esc(s.reason)}</small>` : ''}</div>
            <div class="r-item-score ${s.score ? 's' + s.score : 'none'}">${
              s.score ? `<span class="dots">${dots(s.score)}</span><b>${SCORE_LABEL[s.score]}</b>` : '<b>확인 못 함</b>'
            }</div>
          </div>`
        )
        .join('')}</div>`;
    })
    .join('');

  const qa = (data.qa || [])
    .map(
      (q, i) => `<article class="r-qa">
        <p class="r-q"><span>Q${i + 1}</span>${esc(q.question)}</p>
        ${q.answer ? `<p class="r-a"><b>내 답변</b>${esc(q.answer)}</p>` : ''}
        ${q.comment ? `<p class="r-c"><b>한 줄 평가</b>${esc(q.comment)}</p>` : ''}
        ${q.best ? `<p class="r-best"><b>💡 베스트 답변 예시</b>"${esc(q.best)}"</p>` : ''}
      </article>`
    )
    .join('');

  const teacher = (data.teacherItems || DEFAULT_TEACHER_ITEMS).map((t) => `<li>${esc(t)}</li>`).join('');
  const qaTitle = data.lite ? '💡 베스트 답변 예시' : '🗣️ 질문별 돌아보기와 베스트 답변';

  el.innerHTML = `
    ${data.lite ? '<p class="r-lite">📱 QR로 받은 <b>요약 결과</b>예요. 내가 한 답변과 전체 결과는 선생님이 카카오톡·문자로 보내 주는 링크에서 볼 수 있어요.</p>' : ''}
    <section class="r-hero">
      <div class="r-ring" style="--deg:${deg}deg"><div><b>${sum.total}</b><span>/ ${sum.max || sum.fullMax}점</span></div></div>
      <div class="r-hero-text">
        <p class="r-level">${esc(sum.level)}</p>
        ${data.summary ? `<p class="r-summary">${esc(data.summary)}</p>` : ''}
        <p class="r-meta">${esc(data.dateText || '')} · ${esc(data.job || '')} · ${esc(data.scope || '')}${data.duration ? ` · ${esc(data.duration)}` : ''}</p>
        ${unrated ? `<p class="r-note">이번 면접에서 확인하지 못한 항목 ${unrated}개는 점수에서 뺐어요.</p>` : ''}
      </div>
    </section>

    <section class="r-card r-good">
      <h3>👍 가장 돋보였던 강점</h3>
      <p>${esc(data.strengths || '')}</p>
    </section>
    <section class="r-card r-improve">
      <h3>💡 한 가지만 더 연습해 볼 점</h3>
      <p>${esc(data.improvement || '')}</p>
    </section>

    <section class="r-card">
      <h3>📋 평가표 <small>(항목당 3점 · AI 평가)</small></h3>
      ${scoreRows}
    </section>

    ${qa ? `<section class="r-card"><h3>${qaTitle}</h3>${qa}</section>` : ''}

    ${teacher ? `<section class="r-card r-teacher">
      <h3>🙋 선생님과 함께 이야기할 항목</h3>
      <p>아래 항목은 화면으로 확인하기 어려워 담당 선생님이 직접 이야기해 드려요.</p>
      <ul>${teacher}</ul>
    </section>` : ''}

    <p class="r-help">마음이 힘들 때는 언제든 센터 선생님께 말씀해 주세요.<br />자살예방상담전화 <b>109</b> · 정신건강위기상담전화 <b>1577-0199</b> (24시간)</p>
  `;
}

/* ---------- 링크에 담기 ---------- */
function toB64url(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromB64url(text) {
  const b64 = text.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((text.length + 3) % 4);
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export async function encodeReport(data) {
  const stream = new Blob([new TextEncoder().encode(JSON.stringify(data))]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  return toB64url(new Uint8Array(await new Response(stream).arrayBuffer()));
}

export async function decodeReport(text) {
  const stream = new Blob([fromB64url(text)]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return JSON.parse(await new Response(stream).text());
}
