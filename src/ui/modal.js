// Minimal modal helper. All modals are promise-based so mission code can await
// the player's answer.
import { sound } from '../audio/sound.js';

const backdrop = document.getElementById('modal-backdrop');
const content = document.getElementById('modal-content');

let onOpenChange = () => {};
export function setModalListener(fn) { onOpenChange = fn; }
export function isModalOpen() { return !backdrop.hidden; }

function open(html) {
  content.innerHTML = html;
  backdrop.hidden = false;
  onOpenChange(true);
  sound.play('open');
}
export function closeModal() {
  backdrop.hidden = true;
  content.innerHTML = '';
  onOpenChange(false);
}

/** Show text with buttons; resolves with the clicked button's value. */
export function showDialog(html, buttons = [{ label: 'Continue', value: true }]) {
  return new Promise((resolve) => {
    open(html + '<div class="btn-row">' + buttons.map((b, i) =>
      `<button class="btn ${b.secondary ? 'secondary' : ''}" data-i="${i}">${b.label}</button>`).join('') + '</div>');
    content.querySelectorAll('button[data-i]').forEach((btn) => btn.addEventListener('click', () => {
      const b = buttons[Number(btn.dataset.i)];
      closeModal();
      resolve(b.value);
    }));
  });
}

/** Multiple-choice question. Resolves { correct: boolean, picked: number }. */
export function askQuestion(question, headerHtml = '') {
  return new Promise((resolve) => {
    const html = `${headerHtml}<p><b>${question.prompt}</b></p>
      <div class="choices">${question.choices.map((c, i) => `<button class="choice" data-i="${i}">${c}</button>`).join('')}</div>
      <div id="q-explain"></div>`;
    open(html);
    const buttons = content.querySelectorAll('.choice');
    buttons.forEach((btn) => btn.addEventListener('click', () => {
      const picked = Number(btn.dataset.i);
      const correct = picked === question.answer;
      buttons.forEach((b) => { b.disabled = true; });
      btn.classList.add(correct ? 'correct' : 'wrong');
      buttons[question.answer].classList.add('correct');
      sound.play(correct ? 'correct' : 'incorrect');
      const ex = content.querySelector('#q-explain');
      ex.innerHTML = `<div class="explain">${correct ? '✔ Correct. ' : '✘ Not quite. '}${question.explain}</div>
        <div class="btn-row"><button class="btn" id="q-next">Continue</button></div>`;
      ex.querySelector('#q-next').addEventListener('click', () => { closeModal(); resolve({ correct, picked }); });
    }));
  });
}

/** Custom modal with your own wiring. Returns the content element. */
export function showCustom(html) {
  open(html);
  return content;
}
