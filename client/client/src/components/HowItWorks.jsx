import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

function HowItWorks() {
  const { t } = useTranslation();

  const steps = [
    {
      number: "01",
      title: t("howItWorks.step1Title"),
      desc: t("howItWorks.step1Desc")
    },
    {
      number: "02",
      title: t("howItWorks.step2Title"),
      desc: t("howItWorks.step2Desc")
    },
    {
      number: "03",
      title: t("howItWorks.step3Title"),
      desc: t("howItWorks.step3Desc")
    },
    {
      number: "04",
      title: t("howItWorks.step4Title"),
      desc: t("howItWorks.step4Desc")
    }
  ];

  return (
    <section className="py-16 bg-green-50 sm:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        <h2 className="section-title text-center">
          {t("howItWorks.title")}
        </h2>

        <p className="section-subtitle mx-auto max-w-3xl text-center">
          {t("howItWorks.subtitle")}
        </p>

        <div className="grid gap-6 mt-12 sm:grid-cols-2 sm:gap-8 lg:grid-cols-4">

          {steps.map((step) => (
            <div
              key={step.number}
              className="card card-hover text-center"
            >
              <div className="text-5xl font-bold text-green-700" aria-hidden="true">
                {step.number}
              </div>

              <h3 className="mt-4 text-xl font-bold text-gray-900 sm:text-2xl">
                {step.title}
              </h3>

              <p className="mt-3 text-base leading-7 text-gray-600">
                {step.desc}
              </p>
            </div>
          ))}

        </div>

        <div className="mt-12 text-center">
          <Link to="/register" className="btn btn-primary">
            {t("common.register")}
          </Link>
        </div>

      </div>
    </section>
  );
}

export default HowItWorks;
