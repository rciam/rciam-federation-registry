import countryData from "country-region-data";

const getCountryCode = (country) =>
  typeof country?.countryShortCode === "string"
    ? country.countryShortCode.toLowerCase()
    : null;

const standardCountryCodes = new Set(countryData.map(getCountryCode));

export const getCountryOptions = (customCountries) => {
  const customCountryCodes = new Set();
  const validCustomCountries = (
    Array.isArray(customCountries) ? customCountries : []
  ).filter((country) => {
    const code = getCountryCode(country);
    if (
      typeof country?.countryName !== "string" ||
      !country.countryName ||
      !code ||
      standardCountryCodes.has(code) ||
      customCountryCodes.has(code)
    ) {
      return false;
    }
    customCountryCodes.add(code);
    return true;
  });

  return [...validCustomCountries, ...countryData];
};

export const getCountryCodes = (customCountries) =>
  getCountryOptions(customCountries).map(getCountryCode);
