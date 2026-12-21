// The ingredients arrive after "#", which is never sent to a server.
document.querySelector("iframe").src = "https://wikinova.uk/embed#t=" + location.hash.slice(1);
