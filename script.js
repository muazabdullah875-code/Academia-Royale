
document.addEventListener("DOMContentLoaded", () => {
  const $ = id => document.getElementById(id);

  // Navigation
  const navLinks = document.querySelectorAll("[data-view]");
  const views = document.querySelectorAll(".view");
  const crumb = $("crumb");

  function showView(name) {
    views.forEach(view =>
      view.classList.toggle("active", view.id === `view-${name}`)
    );

    navLinks.forEach(link =>
      link.classList.toggle("active", link.dataset.view === name)
    );

    if (crumb) {
      const active = [...navLinks].find(link => link.dataset.view === name);
      crumb.textContent = active ? active.textContent.trim() : name;
    }

    $("sidebar")?.classList.remove("open");
  }

  navLinks.forEach(link =>
    link.addEventListener("click", () => showView(link.dataset.view))
  );

  document.querySelectorAll("[data-open]").forEach(button =>
    button.addEventListener("click", () => {
      showView("tools");
      setTimeout(() => {
        if (button.dataset.open === "calculator") $("calcDisplay")?.focus();
      }, 50);
    })
  );

  document.querySelectorAll(".quick-card[data-view]").forEach(button =>
    button.addEventListener("click", () => showView(button.dataset.view))
  );

  $("menuToggle")?.addEventListener("click", () =>
    $("sidebar")?.classList.toggle("open")
  );

  // Date
  if ($("today")) {
    $("today").textContent = new Date().toLocaleDateString(undefined, {
      weekday: "short", day: "numeric", month: "short"
    });
  }

  // Calculator
  let expression = "";
  const display = $("calcDisplay");

  document.querySelectorAll("[data-calc]").forEach(button => {
    button.addEventListener("click", () => {
      const value = button.dataset.calc;

      if (value === "clear") expression = "";
      else if (value === "equals") {
        try {
          if (!/^[0-9+\-*/().%\s]+$/.test(expression)) throw Error();
          const result = Function(`"use strict"; return (${expression})`)();
          if (!Number.isFinite(result)) throw Error();
          expression = String(result);
        } catch {
          expression = "Error";
        }
      } else {
        if (expression === "Error") expression = "";
        expression += value;
      }

      if (display) display.value = expression || "0";
    });
  });

  // Pomodoro timer
  let seconds = 25 * 60;
  let timer = null;
  let studySeconds = 0;

  const timerDisplay = $("timerDisplay");
  const timerStatus = $("timerStatus");

  function updateTimer() {
    if (timerDisplay) {
      timerDisplay.textContent =
        `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
    }
  }

  function stopTimer() {
    clearInterval(timer);
    timer = null;
  }

  function startTimer() {
    if (timer) return;

    if (timerStatus) timerStatus.textContent = "Timer running";

    timer = setInterval(() => {
      if (seconds > 0) {
        seconds--;

        if (timerStatus?.textContent === "Timer running") {
          studySeconds++;
          if ($("studyTimeStat")) {
            $("studyTimeStat").innerHTML =
              `${Math.floor(studySeconds / 60)} <small>min</small>`;
          }
        }

        updateTimer();
      } else {
        stopTimer();
        if (timerStatus) timerStatus.textContent = "Session complete!";
        alert("Your timer session is complete!");
      }
    }, 1000);
  }

  $("timerStart")?.addEventListener("click", () => {
    if (timer) {
      stopTimer();
      if (timerStatus) timerStatus.textContent = "Timer paused";
    } else {
      startTimer();
    }
    $("timerStart").textContent = timer ? "Start" : "Pause";
  });

  $("timerReset")?.addEventListener("click", () => {
    stopTimer();
    const activeMode = document.querySelector(".mode.active");
    seconds = Number(activeMode?.dataset.minutes || 25) * 60;
    $("timerStart").textContent = "Start";
    if (timerStatus) timerStatus.textContent = "Ready to focus";
    updateTimer();
  });

  document.querySelectorAll(".mode").forEach(button => {
    button.addEventListener("click", () => {
      stopTimer();
      document.querySelectorAll(".mode").forEach(item =>
        item.classList.remove("active")
      );
      button.classList.add("active");
      seconds = Number(button.dataset.minutes) * 60;
      $("timerStart").textContent = "Start";
      if (timerStatus) timerStatus.textContent = button.dataset.label;
      updateTimer();
    });
  });

  updateTimer();

  // Flashcards
  let flashcards = [
    ["What is the chemical symbol for water?", "H₂O"],
    ["What is the powerhouse of the cell?", "Mitochondria"],
    ["What is 5 × 6?", "30"],
    ["What is the largest planet?", "Jupiter"],
    ["What gas do plants absorb?", "Carbon dioxide"]
  ];

  let flashIndex = 0;
  let flipped = false;

  function renderFlashcard() {
    const card = flashcards[flashIndex];
    if (!card) return;

    $("flashQuestion").textContent = flipped ? card[1] : card[0];
    $("flashCount").textContent =
      `CARD ${flashIndex + 1} OF ${flashcards.length}`;
  }

  function flipCard() {
    flipped = !flipped;
    renderFlashcard();
  }

  $("flashcard")?.addEventListener("click", flipCard);
  $("flashFlip")?.addEventListener("click", flipCard);

  $("flashPrev")?.addEventListener("click", () => {
    flashIndex = (flashIndex - 1 + flashcards.length) % flashcards.length;
    flipped = false;
    renderFlashcard();
  });

  $("flashNext")?.addEventListener("click", () => {
    flashIndex = (flashIndex + 1) % flashcards.length;
    flipped = false;
    renderFlashcard();
  });

  $("addFlash")?.addEventListener("click", () => {
    const question = $("flashQInput").value.trim();
    const answer = $("flashAInput").value.trim();

    if (!question || !answer) {
      alert("Enter both a question and an answer.");
      return;
    }

    flashcards.push([question, answer]);
    flashIndex = flashcards.length - 1;
    flipped = false;
    $("flashQInput").value = "";
    $("flashAInput").value = "";
    renderFlashcard();
  });

  renderFlashcard();

  // Dictionary
  $("dictionaryForm")?.addEventListener("submit", async event => {
    event.preventDefault();

    const word = $("dictionaryInput").value.trim();
    const result = $("dictionaryResult");
    if (!word) return;

    result.textContent = "Searching...";

    try {
      const response = await fetch(
        `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`
      );

      if (!response.ok) throw Error();

      const data = await response.json();
      const meanings = data[0].meanings || [];

      result.textContent = meanings
        .map(item => `${item.partOfSpeech}: ${item.definitions[0]?.definition || ""}`)
        .join("\n\n") || "No definition found.";
    } catch {
      result.textContent = "Word not found. Check spelling or internet connection.";
    }
  });

  // Notes
  let notes = JSON.parse(localStorage.getItem("studyspace-notes-list") || "[]");

  function renderNotes() {
    const list = $("notesList");
    if (!list) return;

    list.innerHTML = "";
    notes.forEach((note, index) => {
      const article = document.createElement("article");
      article.className = "saved-note";

      const heading = document.createElement("h3");
      heading.textContent = note.title;

      const body = document.createElement("p");
      body.textContent = note.body;

      const remove = document.createElement("button");
      remove.textContent = "Delete";
      remove.addEventListener("click", () => {
        notes.splice(index, 1);
        saveNotes();
      });

      article.append(heading, body, remove);
      list.appendChild(article);
    });

    if ($("notesStat")) $("notesStat").textContent = notes.length;
  }

  function saveNotes() {
    localStorage.setItem("studyspace-notes-list", JSON.stringify(notes));
    renderNotes();
  }

  $("saveNote")?.addEventListener("click", () => {
    const title = $("noteTitle").value.trim();
    const body = $("noteBody").value.trim();

    if (!title || !body) {
      alert("Please enter a title and note.");
      return;
    }

    notes.push({ title, body });
    $("noteTitle").value = "";
    $("noteBody").value = "";
    saveNotes();
  });

  renderNotes();

  // Schedule
  let tasks = JSON.parse(localStorage.getItem("studyspace-tasks") || "[]");

  function renderTasks() {
    const list = $("taskList");
    if (!list) return;

    list.innerHTML = "";

    tasks.forEach((task, index) => {
      const row = document.createElement("div");
      row.className = "task-item";

      const label = document.createElement("label");
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = task.done;

      checkbox.addEventListener("change", () => {
        tasks[index].done = checkbox.checked;
        saveTasks();
      });

      const text = document.createElement("span");
      text.textContent = `${task.text} — ${task.date}`;
      if (task.done) text.style.textDecoration = "line-through";

      label.append(checkbox, text);

      const remove = document.createElement("button");
      remove.textContent = "Delete";
      remove.addEventListener("click", () => {
        tasks.splice(index, 1);
        saveTasks();
      });

      row.append(label, remove);
      list.appendChild(row);
    });
  }

  function saveTasks() {
    localStorage.setItem("studyspace-tasks", JSON.stringify(tasks));
    renderTasks();
  }

  $("scheduleForm")?.addEventListener("submit", event => {
    event.preventDefault();

    const text = $("taskInput").value.trim();
    const date = $("taskDate").value;
    if (!text || !date) return;

    tasks.push({ text, date, done: false });
    $("scheduleForm").reset();
    saveTasks();
  });

  renderTasks();

  // Quiz
  const questions = [
    { subject: "Science", q: "Which planet is called the Red Planet?", a: ["Earth", "Mars", "Jupiter", "Venus"], correct: 1 },
    { subject: "Mathematics", q: "What is 12 × 8?", a: ["84", "92", "96", "108"], correct: 2 },
    { subject: "Science", q: "Which gas do plants absorb?", a: ["Oxygen", "Nitrogen", "Carbon dioxide", "Hydrogen"], correct: 2 },
    { subject: "English", q: "What is the opposite of 'ancient'?", a: ["Old", "Modern", "Historic", "Past"], correct: 1 },
    { subject: "General Knowledge", q: "What is the capital of Bangladesh?", a: ["Chattogram", "Dhaka", "Khulna", "Rajshahi"], correct: 1 }
  ];

  let quizIndex = 0;
  let score = 0;
  let answered = false;

  function getQuestions() {
    const subject = $("subjectSelect")?.value || "All subjects";
    return questions.filter(q => subject === "All subjects" || q.subject === subject);
  }

  function renderQuestion() {
    const list = getQuestions();
    if (!list.length) return;

    if (quizIndex >= list.length) quizIndex = 0;
    const q = list[quizIndex];
    answered = false;

    $("questionNumber").textContent = `Question ${quizIndex + 1} of ${list.length}`;
    $("quizScore").textContent = `Score: ${score}`;
    $("questionText").textContent = q.q;
    $("answerFeedback").textContent = "";
    $("nextQuestion").disabled = true;
    $("quizProgress").style.width = `${(quizIndex / list.length) * 100}%`;

    const options = $("answerOptions");
    options.innerHTML = "";

    q.a.forEach((answer, index) => {
      const button = document.createElement("button");
      button.className = "answer-option";
      button.textContent = answer;

      button.addEventListener("click", () => {
        if (answered) return;
        answered = true;

        if (index === q.correct) {
          score++;
          $("answerFeedback").textContent = "Correct! Well done.";
          button.classList.add("correct");
        } else {
          $("answerFeedback").textContent = `The correct answer is ${q.a[q.correct]}.`;
          button.classList.add("incorrect");
          options.children[q.correct].classList.add("correct");
        }

        $("quizScore").textContent = `Score: ${score}`;
        $("nextQuestion").disabled = false;
        $("mcqStat").textContent = Number($("mcqStat").textContent) + 1;
      });

      options.appendChild(button);
    });
  }

  $("nextQuestion")?.addEventListener("click", () => {
    quizIndex++;
    if (quizIndex >= getQuestions().length) {
      $("answerFeedback").textContent = `Quiz complete! Your score: ${score}`;
      $("nextQuestion").disabled = true;
      return;
    }
    renderQuestion();
  });

  $("restartQuiz")?.addEventListener("click", () => {
    quizIndex = 0;
    score = 0;
    renderQuestion();
  });

  $("subjectSelect")?.addEventListener("change", () => {
    quizIndex = 0;
    score = 0;
    renderQuestion();
  });

  // Add custom MCQ
  $("addQuestion")?.addEventListener("click", () => {
    const subject = $("newSubject").value.trim();
    const question = $("newQuestion").value.trim();
    const options = ["optionA", "optionB", "optionC", "optionD"]
      .map(id => $(id).value.trim());

    if (!subject || !question || options.some(option => !option)) {
      $("addQuestionMessage").textContent = "Please fill in all fields.";
      return;
    }

    questions.push({
      subject,
      q: question,
      a: options,
      correct: Number($("correctOption").value)
    });

    $("addQuestionMessage").textContent = "Question added!";
    ["newSubject", "newQuestion", "optionA", "optionB", "optionC", "optionD"]
      .forEach(id => $(id).value = "");
  });

  document.querySelectorAll("[data-subject]").forEach(button => {
    button.addEventListener("click", () => {
      const subject = button.dataset.subject;
      const select = $("subjectSelect");

      if ([...select.options].some(option => option.value === subject)) {
        select.value = subject;
      } else {
        select.value = "All subjects";
      }

      quizIndex = 0;
      score = 0;
      renderQuestion();
      showView("exam");
    });
  });

  renderQuestion();

  // Graph plotter
  function drawGraph() {
    const canvas = $("graphCanvas");
    const input = $("graphExpression");
    if (!canvas || !input) return;

    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;

    ctx.clearRect(0, 0, w, h);

    ctx.strokeStyle = "#dddddd";
    ctx.lineWidth = 1;

    for (let x = 0; x <= w; x += 25) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }

    for (let y = 0; y <= h; y += 25) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    ctx.strokeStyle = "#333333";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w / 2, 0);
    ctx.lineTo(w / 2, h);
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();

    let expression = input.value.trim()
      .replace(/\^/g, "**")
      .replace(/\b(sin|cos|tan|sqrt|abs)\s*\(/g, "Math.$1(");

    if (!/^[0-9xX+\-*/().\sMathsincotagrqabs]+$/.test(expression)) {
      alert("Please enter a supported maths expression.");
      return;
    }

    let fn;
    try {
      fn = new Function("x", `"use strict"; return (${expression});`);
    } catch {
      alert("Invalid equation.");
      return;
    }

    ctx.strokeStyle = "#3157d5";
    ctx.lineWidth = 2;
    ctx.beginPath();

    let started = false;

    for (let px = 0; px <= w; px++) {
      const x = (px - w / 2) / 25;
      let y;

      try {
        y = fn(x);
      } catch {
        started = false;
        continue;
      }

      const py = h / 2 - y * 25;

      if (!Number.isFinite(py) || Math.abs(py) > h * 3) {
        started = false;
        continue;
      }

      if (!started) {
        ctx.moveTo(px, py);
        started = true;
      } else {
        ctx.lineTo(px, py);
      }
    }

    ctx.stroke();
  }

  $("graphForm")?.addEventListener("submit", event => {
    event.preventDefault();
    drawGraph();
  });

  drawGraph();

  // Diagrams
  const diagrams = {
    cell: {
      caption: "A simplified plant cell showing major structures.",
      svg: `<svg viewBox="0 0 500 300" role="img" aria-label="Plant cell">
        <rect x="55" y="35" width="390" height="225" rx="35" fill="#bbf7d0" stroke="#15803d" stroke-width="8"/>
        <rect x="72" y="52" width="356" height="190" rx="25" fill="#dcfce7" stroke="#16a34a" stroke-width="3"/>
        <ellipse cx="145" cy="140" rx="38" ry="30" fill="#c084fc"/>
        <rect x="220" y="90" width="155" height="115" rx="20" fill="#93c5fd"/>
        <text x="110" y="190" fill="#14532d">Nucleus</text>
        <text x="255" y="155" fill="#1e3a8a">Vacuole</text>
        <text x="165" y="285" fill="currentColor">Plant cell</text>
      </svg>`
    },
    water: {
      caption: "A simplified diagram of the water cycle.",
      svg: `<svg viewBox="0 0 500 300" role="img" aria-label="Water cycle">
        <circle cx="400" cy="55" r="30" fill="#facc15"/>
        <path d="M0 220 Q120 180 250 220 T500 220 V300 H0Z" fill="#60a5fa"/>
        <path d="M100 100 Q140 55 185 95 Q220 55 260 100" fill="none" stroke="#64748b" stroke-width="18" stroke-linecap="round"/>
        <path d="M120 195 V125 M110 140 L120 125 L130 140" stroke="#2563eb" stroke-width="5" fill="none"/>
        <path d="M350 125 V190 M340 175 L350 190 L360 175" stroke="#2563eb" stroke-width="5" fill="none"/>
        <text x="30" y="165" fill="currentColor">Evaporation</text>
        <text x="120" y="45" fill="currentColor">Condensation</text>
        <text x="365" y="150" fill="currentColor">Rain</text>
      </svg>`
    },
    heart: {
      caption: "A simplified illustration of heart circulation.",
      svg: `<svg viewBox="0 0 500 300" role="img" aria-label="Heart circulation">
        <path d="M245 75 C160 0 75 100 145 175 L250 270 L355 175 C425 100 340 0 255 75 L250 90Z" fill="#f87171" stroke="#991b1b" stroke-width="5"/>
        <path d="M200 85 L200 200" stroke="#2563eb" stroke-width="12" fill="none"/>
        <path d="M300 85 L300 200" stroke="#dc2626" stroke-width="12" fill="none"/>
        <text x="150" y="290" fill="currentColor">Simplified heart diagram</text>
      </svg>`
    }
  };

  function renderDiagram() {
    const selected = $("diagramSelect")?.value || "cell";
    const diagram = diagrams[selected];
    if (!diagram) return;

    $("diagramDisplay").innerHTML = diagram.svg;
    $("diagramCaption").textContent = diagram.caption;
  }

  $("diagramSelect")?.addEventListener("change", renderDiagram);
  renderDiagram();
});
