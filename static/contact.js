// The help page's contact form (3.52.0): name, email and message, sent to
// POST /api/help/contact (contactform.py), which keeps it and mails it to
// the operator inbox when one is set. The words under the button say what
// happened, in plain words, and the form stays filled in if it fails.
(function () {
  "use strict";
  const form = document.getElementById("contact-form");
  if (!form) return;
  const said = document.getElementById("contact-said");
  const button = document.getElementById("contact-send");
  const say = (text, bad) => {
    said.textContent = text;
    said.classList.toggle("contact-bad", Boolean(bad));
  };
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const body = {
      name: form.elements.name.value.trim(),
      email: form.elements.email.value.trim(),
      message: form.elements.message.value.trim(),
      website: form.elements.website.value,
    };
    if (!body.name || !body.email || body.message.length < 2) {
      say("Please fill in your name, your email and a message.", true);
      return;
    }
    button.disabled = true;
    say("Sending…");
    try {
      const response = await fetch("/api/help/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const answer = await response.json().catch(() => ({}));
      if (response.ok) {
        form.reset();
        say(answer.message || "Thank you: your message has reached us.");
      } else if (response.status === 422) {
        say("That email address doesn't look right: please check it.", true);
      } else {
        say((answer && typeof answer.detail === "string" && answer.detail) || "That didn't go through. Please try again in a moment.", true);
      }
    } catch (_) {
      say("That didn't go through: check your connection and try again.", true);
    } finally {
      button.disabled = false;
    }
  });
})();
