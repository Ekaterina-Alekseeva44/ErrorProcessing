function sanitize(html) {
  const el = document.createElement("div");
  el.innerHTML = html;
  return el.textContent;
}

let user;

function setUser(userData) {
  user = userData;
}

function getUser() {
  return user;
}

async function getFilms() {
  try {
    const user = getUser();
    const response = await fetch("https://sb-film.skillbox.cc/films", {
      headers: {
        email: user?.email,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      handleErrorResponse(data);
    }

    return data;
  } catch (error) {
    handleError(error);
    return [];
  }
}

function handleErrorResponse(data) {
  const isNeedAuth = data.errors.some(
    (error) => error.location === "headers" && error.param === "email"
  );

  if (isNeedAuth) {
    const err = new Error("Некорректный email");
    err.name = "AuthError";
    throw err;
  }
}

function handleError(error) {
  if (error.name === "AuthError") {
    throw error;
  }
  console.error(error);
}

function renderTopBar(user) {
  const el = document.createElement("div");
  el.classList.add("topbar");

  el.innerHTML = `
    <span class="topbar-logo">Фильмотека</span>
    <div class="topbar-user user">
      <div class="user-name">${sanitize(user.name)}</div>
      <div class="user-email">${sanitize(user.email)}</div>
    </div>
  `;

  return el;
}

function renderFilms(films) {
  const el = document.createElement("div");
  el.classList.add("films");

  if (films.length === 0) {
    el.innerText = "Cписок фильмов пока пуст";
    return el;
  }

  films.forEach((film) => {
    const filmEl = document.createElement("div");
    filmEl.classList.add("films-card");
    filmEl.dataset.watched = film.isWatched;

    filmEl.textContent = `${film.title} (${film.releaseYear})`;

    el.append(filmEl);
  });

  return el;
}

function renderGlobalError(message) {
  const el = document.createElement("div");

  el.innerHTML = `
    <div class="error">
      <div class="error-title">Упс... Возникла ошибка</div>
      <div class="error-message">${sanitize(message)}</div>
    </div>
  `;

  return el;
}

function renderAuthForm(props) {
  const form = document.createElement("form");
  form.classList.add("authForm");

  form.innerHTML = `
    <label for="name">Ваше имя</label>
    <input id="name" type="text" name="name" required="true" placeholder="Василий" />
    <label for="email">Эл. почта</label>
    <input id="email" type="text" name="email" required="true" placeholder="example@mail.com" />
    <button class="authForm-submit"type="submit">Войти</button>
  `;

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const formData = new FormData(form);
    const formProps = Object.fromEntries(formData);

    props.onSubmit(formProps);
  });

  return form;
}

function initAuth() {
  const app = document.getElementById("app");
  app.innerHTML = "";

  app.append(
    renderAuthForm({
      onSubmit: (user) => {
        setUser(user);
        initApp();
      },
    })
  );
}

async function initApp() {
  const app = document.getElementById("app");
  app.innerHTML = "";

  try {
    const user = getUser();
    if (!user) {
      initAuth();
      return;
    }
    const films = await getFilms();
    app.append(renderTopBar(user));
    app.append(renderFilms(films));
  } catch (error) {
    console.error(error);

    if (error.name === "AuthError") {
      initAuth();
      return;
    }

    app.append(renderGlobalError(error.message));
  }
}


function getErrMsg(error) {
  if (error.name === 'slowConnection')
    return error.message

  if (error.name === 'badResponse')
    return error.message

  if (error.name === 'controllerError')
    return error.message

  return 'Ошибка сети: ' + error.message
}

async function ping() {
  const startTime = Date.now();

  // isError должна быть внутри функции
  let isError = false;
  const controller = new AbortController();
  const timeoutAbort = setTimeout(() => {
    const err = new Error("Медленное соединение (AbortController)");
    err.name = 'controllerError'
    controller.abort(err);
  }, 1000);

  try {
    const response = await fetch("https://sb-film.skillbox.cc/ping", {
      signal: controller.signal,
      method: "POST",
    });
    const responseTime = Date.now() - startTime;

    clearTimeout(timeoutAbort); //если запрос успешен то отменяем

    // можете обрабатывать отдельно (при желании) другие ошибки например:

    if (responseTime > 500) {
      const err = new Error("Медленное соединение");
      err.name = 'slowConnection'
      throw err
    }

    // Сюда не попасть при controller.abort(err); - сразу в catch 

    // if (controller.signal.aborted) {
    //   const err = new Error("Медленное соединение интернета");
    //   err.name = 'controllerError';
    //   throw err;
    // }

  } catch (error) {
    isError = true;
    blockInfoUser(getErrMsg(error));
  }

  if (!isError) clearBlockInfoUser();
}


function clearBlockInfoUser() {
  const oldBlock = document.querySelector(".error");
  if (oldBlock) {
    document.body.removeChild(oldBlock);
  }
}

function blockInfoUser(infoText) {
  // const oldBlock = document.querySelector(".error");
  // if (oldBlock) {
  //   oldBlock.remove();
  // }
  clearBlockInfoUser();

  const blockInfoEl = document.createElement("div");
  blockInfoEl.className = "error";

  blockInfoEl.innerHTML = `

      <div class="error-title">${infoText}</div>
  `;
  document.body.appendChild(blockInfoEl);
}

initApp();

setInterval(() => {
  ping();
}, 5000);

