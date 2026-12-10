import { useTranslation } from "react-i18next";

function About() {
  const { t } = useTranslation();

  return (
    <section
      id="about"
      className="bg-white py-16 sm:py-20"
    >
      <div className="max-w-7xl mx-auto px-4 text-center sm:px-6 lg:px-8">

        <h2 className="section-title">
          {t("about.title")}
        </h2>

        <p className="section-subtitle mx-auto max-w-3xl">
          {t("about.intro")}
        </p>

        <div className="grid gap-6 mt-12 sm:grid-cols-2 sm:gap-8 lg:grid-cols-3">

          <div className="card card-hover">
            <h3 className="text-xl font-bold text-green-700 sm:text-2xl">
              {t("about.ashaTitle")}
            </h3>
            <p className="mt-3 text-base leading-7 text-gray-600">
              {t("about.ashaDesc")}
            </p>
          </div>

          <div className="card card-hover">
            <h3 className="text-xl font-bold text-green-700 sm:text-2xl">
              {t("about.telemedicineTitle")}
            </h3>
            <p className="mt-3 text-base leading-7 text-gray-600">
              {t("about.telemedicineDesc")}
            </p>
          </div>

          <div className="card card-hover sm:col-span-2 lg:col-span-1">
            <h3 className="text-xl font-bold text-green-700 sm:text-2xl">
              {t("about.multilingualTitle")}
            </h3>
            <p className="mt-3 text-base leading-7 text-gray-600">
              {t("about.multilingualDesc")}
            </p>
          </div>

        </div>
      </div>
    </section>
  );
}

export default About;
