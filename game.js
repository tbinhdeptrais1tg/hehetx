(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const state = { balance: 1000, selected: null, busy: false, rounds: 0 };
  const diceFaces = ['⚀','⚁','⚂','⚃','⚄','⚅'];
  const dice = [$('die1'), $('die2'), $('die3')];

  function updateBalance() { $('balance').textContent = state.balance.toLocaleString('vi-VN'); }
  function setStatus(message) { $('status').textContent = message; }
  function selectChoice(choice) {
    if (state.busy) return;
    state.selected = choice;
    document.querySelectorAll('.choice').forEach((button) => {
      const active = button.dataset.choice === choice;
      button.classList.toggle('selected', active);
      button.setAttribute('aria-pressed', String(active));
    });
    setStatus(`Bạn đã chọn ${choice.toUpperCase()}. Nhập số xu rồi lắc!`);
  }
  function randomDie() { return Math.floor(Math.random() * 6) + 1; }
  function addHistory(total, outcome, won, bet) {
    state.rounds += 1;
    $('roundCount').textContent = `${state.rounds} ván`;
    const list = $('historyList');
    const empty = list.querySelector('.empty-history');
    if (empty) empty.remove();
    const item = document.createElement('li');
    const left = document.createElement('span');
    const right = document.createElement('strong');
    left.textContent = `Ván ${state.rounds}: ${outcome} · ${total} điểm`;
    right.textContent = `${won ? '+' : '-'}${bet.toLocaleString('vi-VN')} xu`;
    right.className = won ? 'win' : 'loss';
    item.append(left, right);
    list.prepend(item);
    while (list.children.length > 8) list.lastElementChild.remove();
  }
  function roll() {
    if (state.busy) return;
    if (!state.selected) { setStatus('Bạn hãy chọn TÀI hoặc XỈU trước nhé.'); return; }
    const bet = Number($('betAmount').value);
    if (!Number.isSafeInteger(bet) || bet < 1 || bet > state.balance) {
      setStatus('Số xu cược không hợp lệ hoặc vượt quá số dư.'); return;
    }

    state.busy = true;
    state.balance -= bet;
    updateBalance();
    $('rollButton').disabled = true;
    $('resetButton').disabled = true;
    document.querySelectorAll('.choice').forEach((button) => button.disabled = true);
    $('diceStage');
    const stage = document.querySelector('.dice-stage');
    stage.classList.add('shaking');
    setStatus('Đang lắc xúc xắc… chờ kết quả!');

    // Sinh kết quả tại thời điểm lắc; không hiển thị cho tới khi hiệu ứng kết thúc.
    const values = [randomDie(), randomDie(), randomDie()];
    window.setTimeout(() => {
      stage.classList.remove('shaking');
      values.forEach((value, index) => { dice[index].textContent = diceFaces[value - 1]; });
      const total = values.reduce((sum, value) => sum + value, 0);
      const triple = values[0] === values[1] && values[1] === values[2];
      const outcome = total >= 11 ? 'TÀI' : 'XỈU';
      const won = !triple && (
  (total >= 11 && state.selected === 'tai') ||
  (total <= 10 && state.selected === 'xiu')
);

if (triple) {
  state.balance += bet;
} else if (won) {
  state.balance += bet * 2;
}

updateBalance();
      updateBalance();
      setStatus(`${values.join(' + ')} = ${total} · ${triple ? 'BỘ BA — HÒA' : outcome + (won ? ' — BẠN THẮNG!' : ' — BẠN THUA!')}`);
      addHistory(total, triple ? 'BỘ BA' : outcome, won, bet);
      state.selected = null;
      document.querySelectorAll('.choice').forEach((button) => {
        button.disabled = false;
        button.classList.remove('selected');
        button.setAttribute('aria-pressed', 'false');
      });
      state.busy = false;
      $('rollButton').disabled = false;
      $('resetButton').disabled = false;
    }, 2600);
  }
  function resetGame() {
    if (state.busy) return;
    state.balance = 1000;
    state.rounds = 0;
    state.selected = null;
    updateBalance();
    $('roundCount').textContent = '0 ván';
    $('historyList').innerHTML = '<li class="empty-history">Chưa có ván nào.</li>';
    $('betAmount').value = 100;
    dice.forEach((die, index) => { die.textContent = diceFaces[index]; });
    document.querySelectorAll('.choice').forEach((button) => {
      button.classList.remove('selected');
      button.setAttribute('aria-pressed', 'false');
    });
    setStatus('Đã đặt lại số dư. Chọn cửa để chơi tiếp!');
  }

  document.querySelectorAll('.choice').forEach((button) => button.addEventListener('click', () => selectChoice(button.dataset.choice)));
  $('rollButton').addEventListener('click', roll);
  $('resetButton').addEventListener('click', resetGame);
  $('maxButton').addEventListener('click', () => { $('betAmount').value = state.balance; });
  updateBalance();

  // Tùy chọn tải cấu hình JSON; game vẫn chạy với giá trị mặc định nếu host chặn fetch.
  fetch('config.json').then((response) => {
    if (!response.ok) throw new Error('Không tải được cấu hình');
    return response.json();
  }).then((config) => {
    if (Number.isSafeInteger(config.startingCoins) && config.startingCoins > 0) {
      state.balance = config.startingCoins;
      updateBalance();
    }
  }).catch(() => { /* Dùng cấu hình mặc định khi chạy offline/file:// */ });
})();
