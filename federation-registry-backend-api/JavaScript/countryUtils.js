const countryData = require("country-region-data");

const getCountryCode = (country) =>
  typeof country?.countryShortCode === "string"
    ? country.countryShortCode.toLowerCase()
    : null;

const countryCodes = countryData.map(getCountryCode);
const standardCountryCodes = new Set(countryCodes);

const getCustomCountryCodes = (customCountries) => {
  const customCountryCodes = new Set();
  if (!Array.isArray(customCountries)) {
    return [];
  }

  customCountries.forEach((country) => {
    const code = getCountryCode(country);
    if (
      typeof country?.countryName !== "string" ||
      !country.countryName ||
      !code ||
      standardCountryCodes.has(code) ||
      customCountryCodes.has(code)
    ) {
      return;
    }
    customCountryCodes.add(code);
  });

  return [...customCountryCodes];
};

module.exports = { countryCodes, getCustomCountryCodes };
