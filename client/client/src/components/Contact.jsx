import { useState } from "react";
import { useTranslation } from "react-i18next";

// TODO: Replace with the real contact phone number before going live.
// The number below is a placeholder — it is not a working number.
const CONTACT_PHONE_DISPLAY = "+91 9876543210";
const CONTACT_PHONE_LINK = "tel:+919876543210";

// Email shown on the site. The form opens the visitor's own email app
// addressed to this inbox — no message is stored on our server.
// TODO: Confirm this is the real inbox the team reads.
const CONTACT_EMAIL = "support@swasthgram.in";

function Contact() {
  const { t } = useTranslation();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSent(false);

    if (!name.trim()) {
      setError(t("contact.fillName"));
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError(t("contact.fillValidEmail"));
      return;
    }
    if (!message.trim()) {
      setError(t("contact.fillMessage"));
      return;
    }

    // No contact endpoint exists on the server, so the form honestly
    // opens the visitor's email app with the message ready to send.
    const subject = encodeURIComponent(`Swasthgram — message from ${name.trim()}`);
    const body = encodeURIComponent(
      `Name: ${name.trim()}\nEmail: ${email.trim()}\n\n${message.trim()}`
    );
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`;

    setSent(true);
    setName("");
    setEmail("");
    setMessage("");
  }

  return (
    <section
      id="contact"
      className="py-16 bg-gradient-to-r from-green-700 to-green-600 text-white sm:py-20"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">

        <h2 className="text-3xl font-bold text-center sm:text-4xl">
          {t("contact.title")}
        </h2>

        <p className="text-center mt-4 text-base leading-7 text-green-100 sm:text-lg sm:leading-8">
          {t("contact.subtitle")}
        </p>

        <div className="grid gap-12 mt-12 md:grid-cols-2">

          {/* Left */}
          <div>
            <h3 className="text-xl font-semibold mb-8 sm:text-2xl">
              {t("contact.getInTouch")}
            </h3>

            <p className="mb-5 text-base">📍 Bihar, India</p>
            <p className="mb-5 text-base">
              📞{" "}
              <a href={CONTACT_PHONE_LINK} className="hover:underline">
                {CONTACT_PHONE_DISPLAY}
              </a>
            </p>
            <p className="text-base">
              📧{" "}
              <a href={`mailto:${CONTACT_EMAIL}`} className="hover:underline">
                {CONTACT_EMAIL}
              </a>
            </p>
          </div>

          {/* Right */}
          <form className="space-y-5" onSubmit={handleSubmit} noValidate>

            <div>
              <label htmlFor="contact-name" className="mb-1.5 block text-base font-semibold text-white">
                {t("contact.yourName")}
              </label>
              <input
                id="contact-name"
                type="text"
                placeholder={t("contact.yourName")}
                className={`input${error && !name.trim() ? " input-error" : ""}`}
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </div>

            <div>
              <label htmlFor="contact-email" className="mb-1.5 block text-base font-semibold text-white">
                {t("contact.email")}
              </label>
              <input
                id="contact-email"
                type="email"
                placeholder={t("contact.email")}
                className={`input${error && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ? " input-error" : ""}`}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </div>

            <div>
              <label htmlFor="contact-message" className="mb-1.5 block text-base font-semibold text-white">
                {t("contact.message")}
              </label>
              <textarea
                id="contact-message"
                rows="5"
                placeholder={t("contact.message")}
                className={`input${error && !message.trim() ? " input-error" : ""}`}
                value={message}
                onChange={(event) => setMessage(event.target.value)}
              ></textarea>
            </div>

            {error && (
              <p role="alert" className="alert-error">
                {error}
              </p>
            )}

            {sent && (
              <p role="status" className="alert-success">
                {t("contact.openingEmail")}
              </p>
            )}

            <button
              type="submit"
              className="btn btn-accent"
            >
              {t("contact.sendMessage")}
            </button>

          </form>

        </div>

      </div>
    </section>
  );
}

export default Contact;
