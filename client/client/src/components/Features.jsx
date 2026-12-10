import { useTranslation } from "react-i18next";

function Features() {
  const { t } = useTranslation();

  const features = [
    {
      icon: "🩺",
      title: t("features.telemedicineTitle"),
      desc: t("features.telemedicineDesc")
    },
    {
      icon: "👩‍⚕️",
      title: t("features.ashaTitle"),
      desc: t("features.ashaDesc")
    },
    {
      icon: "📋",
      title: t("features.recordsTitle"),
      desc: t("features.recordsDesc")
    },
    {
      icon: "🚑",
      title: t("features.emergencyTitle"),
      desc: t("features.emergencyDesc")
    },
    {
      icon: "🌐",
      title: t("features.multilingualTitle"),
      desc: t("features.multilingualDesc")
    },
    {
      icon: "💊",
      title: t("features.medicineTitle"),
      desc: t("features.medicineDesc")
    }
  ];

  return (
    <section
      id="features"
      className="py-16 bg-white sm:py-20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        <h2 className="section-title text-center">
          {t("features.title")}
        </h2>

        <p className="section-subtitle mx-auto max-w-3xl text-center">
          {t("features.subtitle")}
        </p>

        <div className="grid gap-6 mt-12 sm:grid-cols-2 sm:gap-8 lg:grid-cols-3">

          {features.map((item, index) => (
            <div
              key={index}
              className="card card-hover"
            >
              <div className="text-5xl mb-4" aria-hidden="true">
                {item.icon}
              </div>

              <h3 className="text-xl font-bold text-green-700 sm:text-2xl">
                {item.title}
              </h3>

              <p className="mt-3 text-base leading-7 text-gray-600">
                {item.desc}
              </p>
            </div>
          ))}

        </div>

      </div>
    </section>
  );
}

export default Features;
