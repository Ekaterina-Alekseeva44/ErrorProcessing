
function greeting() {   //Мой код
  const userName = prompt("Введите имя пользователя");
  if (userName !== "") {
    alert(`Привет, ${userName}!`)
  } else {
    throw new Error("Имя пользователя не введено");
  }
}

try {
  greeting()

} catch (error) {
  alert(error.message);
}


