'use strict';

// hello
// you shouldnt be here :P

// lists
const page = Number(document.body.dataset.page);
const $ = id => document.getElementById(id);
const pages = ['index.html','page2.html','page3.html','page4.html','page5.html','page6.html'];
const qualities = ['Strength','Independence','Confidence','Loyalty','Discipline','Intelligence','Courage','Financial success','Leadership','Honesty','Responsibility','Competitiveness','Emotional control','Kindness','Selflessness'];
const criticismOptions = ['A man','A woman','Both equally','Neither','Unsure'];
const life = ['Personality','Hobbies','Friendships','Career aspirations','Clothing preferences','Relationship with your parents','Confidence','How you express emotions'];
const answers = ['Same','Different','Unsure'];
const topics = [
 {name:'Holding a Handbag', scene:'Your girlfriend asks you to hold her handbag while she tries on a jacket. You\'re waiting alone. How do you carry it?', again:'Your friends suddenly walk past. How do you hold it now?', options:['Over my shoulder','By the handles at my side','Away from my body']},
 {name:'The Aux Cord', scene:'You\'re in the car, and your guilty pleasure song just started playing. What do you do?', again:'Your friends get in while the song is playing. What do you do?', options:['Keep it playing','Change the song','Turn it down']},
 {name:'At the Gym', scene:'You\'re at the gym by yourself. You just finished a tiring set with the maximum weight you\'re comfortable with. What do you do for your next set?', again:'Someone you want to impress is watching. What do you try doing now?', options:['Go lighter','Keep the same weight','Go heavier']}
];

// choices
const KEY = 'manmade.choices.v1';
const fresh = () => ({men:[], criticism:{}, choices:[[],[],[]], women:[], order:[], life:[], values:[], edited:false, compared:false, stamp:0});
const valid = (n,max) => Number.isInteger(n) && n>=0 && n<max;
function safe(raw) {
  const x=fresh();
  if (!raw || typeof raw !== 'object') return x;
  for(const k of ['men','women','order','values']) {
    if (Array.isArray(raw[k])) x[k]=[...new Set(raw[k].filter(n=>valid(n,15)))].slice(0,k==='order'?15:5);
  }
  for (let i = 0; i < qualities.length; i++) {
    if (valid(raw.criticism?.[i], criticismOptions.length)) x.criticism[i] = raw.criticism[i];
  }
  for(let i=0;i<3;i++) {
    const pair=raw.choices?.[i];
    if(valid(pair?.[0],3)) x.choices[i].push(pair[0]);
    if(x.choices[i].length && valid(pair?.[1],3)) x.choices[i].push(pair[1]);
  }
  for(let i=0;i<8;i++) if(valid(raw.life?.[i],3)) x.life[i]=raw.life[i];
  x.edited=raw.edited===true;
  x.compared=raw.compared===true;
  x.stamp=Number.isSafeInteger(raw.stamp)?raw.stamp:0;
  return x;
}
let useFragment=location.protocol==='file:';
function read() {
  let cached = fresh();
  try {cached=safe(JSON.parse(sessionStorage.getItem(KEY)));} catch {useFragment=true;}
  if(location.hash.startsWith('#answers=')) {
    try {const onLink=safe(JSON.parse(atob(location.hash.slice(9))));if(onLink.stamp>=cached.stamp) return onLink;} catch {}
  }
  return cached;
}
let state=read();
function fragment(){return useFragment?'#answers='+btoa(JSON.stringify(state)):'';}
function save() {
  state.stamp=Date.now();
  try {sessionStorage.setItem(KEY,JSON.stringify(state));} catch {useFragment=true;}
  const suffix=fragment();
  if(useFragment) {try {history.replaceState(null,'',suffix);} catch {}}
  document.querySelectorAll('[data-go]').forEach(link=>link.href=pages[Number(link.dataset.go)-1]+suffix);
}
window.addEventListener('pageshow',e=>{
  if(e.persisted && read().stamp>state.stamp) location.reload();
});

// github test
function link(number, text) {
  return '<a data-go="' + number + '" href="' + pages[number - 1] + fragment() + '">' + text + '</a>';
}

$('toTop').onclick = event => {
  event.preventDefault();
  window.scrollTo(0, 0);
  document.querySelector('h1').tabIndex = -1;
  document.querySelector('h1').focus({preventScroll: true});
};

function changed() {
  if ($('incomplete')) $('incomplete').hidden = true;
  save();
}

function answeredPairs() {
  return state.choices.filter(pair => pair.length === 2).length;
}

function changes() {
  return state.choices.filter(pair => pair.length === 2 && pair[0] !== pair[1]).length;
}

function tallies() {
  return answers.map((_, n) => state.life.filter(value => value === n).length);
}

function missing() {
  if (page === 1 && state.men.length < 5 || page === 4 && state.women.length < 5)
    return 'Choose five qualities to complete this page.';
  if (page === 2 && state.men.length < 5)
    return 'Choose five traits on ' + link(1, 'page 1') + ' first.';
  if (page === 2 && !criticismComplete())
    return 'Choose an answer for each quality to see your conclusion.';
  if (page === 3 && answeredPairs() < 3)
    return 'Answer both parts of each situation to compare your choices.';
  if (page === 5 && tallies().reduce((a, b) => a + b) < 8)
    return 'Answer all eight questions to see your results.';
}

if ($('next')) {
  $('next').onclick = event => {
    const message = missing();
    if (!message) return;
    event.preventDefault();
    $('incomplete').innerHTML = message + ' ' + link(page + 1, 'Skip for now');
    $('incomplete').hidden = false;
    $('incomplete').querySelector('a').focus();
  };
}

function dropdown(options, value, prompt) {
  const select = document.createElement('select');
  select.add(new Option(prompt, ''));
  options.forEach((text, i) => select.add(new Option(text, i)));
  select.value = value ?? '';
  return select;
}

function labelledSelect(parent, text, options, value, prompt) {
  const label = document.createElement('label');
  label.className = 'row';
  const caption = document.createElement('span');
  caption.textContent = text;
  const select = dropdown(options, value, prompt);
  label.append(caption, ' ', select);
  parent.append(label);
  return select;
}

function names(ids) {
  return ids.map(i => qualities[i]).join(', ') || 'None';
}

// index
function checklist(key) {
  const selected = state[key];
  const ids = qualities.map((text, i) => i);
  if (page === 4 && state.order.length !== ids.length) {
    state.order = ids.slice();
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [state.order[i], state.order[j]] = [state.order[j], state.order[i]];
    }
  }

  function update() {
    const done = selected.length === 5;
    $('count').textContent = selected.length + ' of 5 selected.' +
      (done ? ' Uncheck one to choose a different quality.' : '');
    if (page === 1) $('definition').hidden = !done;
    if (page === 4) comparison();
    if (page === 6) {
      $('compare').disabled = !done;
      if (!state.compared || !done) $('finalResult').replaceChildren();
    }
  }

  for (const id of page === 4 ? state.order : ids) {
    const label = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = selected.includes(id);
    input.onchange = () => {
      if (input.checked && selected.length === 5) {
        input.checked = false;
        $('count').textContent = 'You chose five. Uncheck one before choosing another.';
        return;
      }
      if (input.checked) selected.push(id);
      else selected.splice(selected.indexOf(id), 1);
      if (page === 1 && !state.edited) state.values = selected.slice();
      if (page === 1 || page === 6) state.compared = false;
      if (page === 6) state.edited = true;
      changed();
      update();
    };
    label.append(input, ' ', qualities[id]);
    $('traits').append(label);
  }
  update();
}

// page 2
function criticismComplete() {
  return state.men.length === 5 && state.men.every(i => state.criticism[i] !== undefined);
}

// qualities from index
function criticismGroups() {
  return criticismOptions.map((label, id) => ({
    label,
    traits: state.men.filter(i => state.criticism[i] === id)
  })).filter(group => group.traits.length > 0)
    .sort((a, b) => b.traits.length - a.traits.length);
}

function criticismPage() {
  const form = $('sourcesForm');
  const result = $('sourceResult');
  if (state.men.length < 5) {
    $('instructions').textContent = 'This activity uses the five qualities you would have picked previously.';
    form.innerHTML = '<p>' + link(1, 'Click here to choose your five qualities') + ' to get started. (recommended) </p>';
    return;
  }

  function showResults() {
    if (!criticismComplete()) {
      result.replaceChildren();
      return;
    }

    const groups = criticismGroups();
    const rows = groups.map(group => {
      const count = group.traits.length;
      return '<li>' + group.label + ': ' + count + ' of 5 (' + count * 20 + '%) &mdash; ' +
        names(group.traits) + '</li>';
    });

    // insert quality into sentence
    const example = groups[0];
    const trait = qualities[example.traits[0]].toLowerCase();
    let question;
    if (example.label === 'A man' || example.label === 'A woman') {
      const person = example.label === 'A man' ? 'a guy' : 'a girl';
      question = 'If ' + person + ' expects more criticism for lacking ' + trait +
        ', what might they do differently around friends? Is it an act?';
    } else if (example.label === 'Both equally') {
      question = 'You expect both to get equal criticism for lacking ' + trait +
        '. When you selected it, were you thinking about what makes a good man, or what makes a good person?';
    } else if (example.label === 'Neither') {
      question = 'So you associate ' + trait + ' with being a man, but you expect neither person to be criticised for lacking it. ' +
        'Do you just admire it, or do you still think it is something you expect from a man?';
    } else {
      question = 'Let me help: think of the last time someone around you showed a lack of ' + trait +
        '. What did people say or do, if anything?';
    }

    result.innerHTML = '<p><b>Summary:</b></p><ul>' + rows.join('') + '</ul><p>' + question + '</p>';
  }

  for (const i of state.men) {
    const select = labelledSelect(form, qualities[i], criticismOptions,
      state.criticism[i], 'Choose an answer');
    select.onchange = () => {
      if (select.value === '') delete state.criticism[i];
      else state.criticism[i] = Number(select.value);
      changed();
      showResults();
    };
  }
  showResults();
}

// page 3
function situations() {
  function showResults() {
    if (answeredPairs() < 3) {
      $('behaviour').replaceChildren();
      return;
    }
    const count = changes();
    const summary = topics.map((topic, i) => {
      const [a, b] = state.choices[i];
      const different = a !== b;
      return '<li>' + topic.name + ': ' + topic.options[a] +
        (different ? ', then ' + topic.options[b] : ' both times') + '.</li>';
    });
    $('behaviour').innerHTML = '<p>You changed your answer in ' + count + ' of 3 situations.</p>' +
      '<ul>' + summary.join('') + '</ul><p>' +
      (count ? 'Think about one of the answers you changed. If the same people were present, but you knew for a fact they wouldn\'t judge you, would you still have changed your behaviour?'
             : 'Even though your answers remained the same, would the presence of others, if this was real, make you suddenly conscious about any of your decisions?') + '</p>';
  }

  topics.forEach((topic, i) => {
    const heading = document.createElement('h2');
    heading.textContent = topic.name;
    const group = document.createElement('div');
    group.className = 'indent';
    $('situations').append(heading, group);
    const pair = state.choices[i];
    const questions = [topic.scene, topic.again];
    const fields = questions.map((question, j) => {
      const row = document.createElement('p');
      const label = document.createElement('label');
      const select = dropdown(topic.options, pair[j], 'Choose an answer');
      label.append(question, document.createElement('br'), select);
      row.append(label);
      group.append(row);
      select.onchange = () => {
        if (select.value === '') {
          pair.length = j;
          if (j === 0) fields[1].querySelector('select').value = '';
        } else {
          pair[j] = Number(select.value);
        }
        fields[1].hidden = pair.length === 0;
        changed();
        showResults();
      };
      return row;
    });
    fields[1].hidden = pair.length === 0;
  });
  showResults();
}

// page 4
function comparison() {
  const a = state.men, b = state.women;
  if (b.length < 5) {
    $('comparison').replaceChildren();
    return;
  }
  if (a.length < 5) {
    $('comparison').innerHTML = '<p>Finish ' + link(1, 'your first list') + ' to compare.</p>';
    return;
  }
  const both = a.filter(i => b.includes(i));
  $('comparison').innerHTML = '<p>You chose ' + both.length + ' of the same five qualities.</p>' +
    '<ul><li>Men\'s list only: ' + names(a.filter(i => !b.includes(i))) + '</li>' +
    '<li>Both lists: ' + names(both) + '</li>' +
    '<li>Women\'s list only: ' + names(b.filter(i => !a.includes(i))) + '</li></ul><p>' +
    (both.length === 5 ? 'Do the men and women in your life get equal credit for showing these qualities?'
      : 'Think of a quality you selected for only one gender. If a man and a woman both demonstrated that quality through the exact same behaviour, would you perceive it differently?') + '</p>';
}

// page 5
function lifePage() {
  function showResults() {
    const [same, different, unsure] = tallies();
    if (same + different + unsure !== life.length) {
      $('lifeResult').replaceChildren();
      return;
    }
    const items = life.filter((_, i) => state.life[i] === 1);
    let prompt = 'Would the people around you have encouraged the same choices? Or was it all you?';
    if (unsure === life.length) prompt = 'Are you trying to unlock a secret answer? Think about a hobby you enjoy and start from there.';
    if (items.length) prompt = 'You marked ' + items.join(', ').toLowerCase() +
      ' as different. What might have happened around you differently to influence that? Or is it because you feel like you have to do it to uphold your gender expectation?';
    $('lifeResult').innerHTML = '<p>Same: ' + same + '. Different: ' + different +
      '. Unsure: ' + unsure + '.</p><p>' + prompt + '</p>';
  }

  life.forEach((text, i) => {
    const select = labelledSelect($('otherLife'), text, answers, state.life[i], 'Choose an answer');
    select.onchange = () => {
      if (select.value === '') delete state.life[i];
      else state.life[i] = Number(select.value);
      changed();
      showResults();
    };
  });
  showResults();
}

// oage 6
function reflection() {
  const first = state.men;
  const criticism = criticismComplete() && criticismGroups()
    .map(group => group.label + ': ' + group.traits.length).join('; ');
  const [same, different, unsure] = tallies();
  const common = first.filter(i => state.women.includes(i));
  const results = [
    ['Your first five', first.length === 5 && names(first)],
    ['Who would get more criticism', criticism],
    ['Changed around others', answeredPairs() === 3 && changes() + ' of 3 situations'],
    ['Qualities on both lists', first.length === 5 && state.women.length === 5 && names(common)],
    ['Growing up as a girl', same + different + unsure === life.length &&
      different + ' different, ' + same + ' the same, ' + unsure + ' unsure']
  ];
  $('results').innerHTML = results.map(([label, answer], i) =>
    '<li>' + link(i + 1, label) + ': ' + (answer || 'Not finished') + '</li>').join('');

  if (!state.edited) state.values = first.slice();
  if (first.length !== 5) {
    $('finalhelp').innerHTML = 'Finish ' + link(1, 'your first list') + ' to compare your choices.';
  } else if (!state.edited) {
    $('finalhelp').textContent = 'Your original five are selected. You can decide to keep or change them.';
  } else {
    $('finalhelp').textContent = 'These are the choices you last made for yourself.';
  }
  checklist('values');

  function compare() {
    const values = state.values;
    if (first.length < 5) {
      $('finalResult').innerHTML = '<p>Your choices are saved. ' +
        link(1, 'Complete your first list') + ' to compare.</p>';
      return;
    }
    const kept = first.filter(i => values.includes(i));
    $('finalResult').innerHTML = '<p>You kept ' + kept.length + ' of your original five.</p>' +
      '<ul><li>What you associate with masculinity: ' + names(first) + '</li>' +
      '<li>What you want for yourself: ' + names(values) + '</li></ul><p>' +
      (kept.length === 5 ? 'It\'s important to keep in mind that if another guy chose different qualities, it won\'t make him any less of who he is.'
        : 'Notice how some qualities seem important to your understanding of masculinity, but less important to the person you actually want to be?') + '</p>';
  }

  $('compare').onclick = () => {
    state.compared = true;
    changed();
    compare();
    $('finalResult').scrollIntoView({block: 'nearest'});
  };
  if (state.compared && state.values.length === 5) compare();
}

if (page === 1) checklist('men');
if (page === 2) criticismPage();
if (page === 3) situations();
if (page === 4) checklist('women');
if (page === 5) lifePage();
if (page === 6) reflection();
save();
