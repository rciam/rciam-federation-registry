import React from "react";
import ReactDOM from "react-dom";
import { Formik } from "formik";
import { CountrySelect } from "./Components/Inputs.js";
import { getCountryCodes, getCountryOptions } from "./countryUtils.js";

const customCountries = [
  {
    countryName: "International organisation",
    countryShortCode: "INT",
  },
  {
    countryName: "(ERIC) European Research Infrastructure Consortium",
    countryShortCode: "ERIC",
  },
];

describe("custom countries", () => {
  it("adds configured options before the standard countries", () => {
    const options = getCountryOptions(customCountries);

    expect(options.slice(0, 2)).toEqual(customCountries);
    expect(options.length).toBeGreaterThan(customCountries.length);
    expect(getCountryOptions().length).toBe(options.length - 2);
  });

  it("accepts configured and standard codes case-insensitively", () => {
    const codes = getCountryCodes(customCountries);

    expect(codes).toEqual(expect.arrayContaining(["int", "eric", "gr"]));
    expect(getCountryCodes()).not.toContain("int");
  });

  it("ignores malformed, duplicate, and standard-code configuration", () => {
    const standardOptions = getCountryOptions();
    const options = getCountryOptions([
      ...customCountries,
      null,
      {},
      { countryName: "Missing code" },
      { countryName: "Invalid code", countryShortCode: 42 },
      { countryName: "", countryShortCode: "EMPTY" },
      { countryName: "Duplicate code", countryShortCode: "int" },
      { countryName: "Standard code collision", countryShortCode: "GR" },
    ]);

    expect(options.slice(0, 2)).toEqual(customCountries);
    expect(options).toHaveLength(standardOptions.length + 2);
    expect(
      options.every((country) => typeof country.countryShortCode === "string"),
    ).toBe(true);
    expect(getCountryOptions({})).toEqual(standardOptions);
  });

  it("renders custom options and keeps a custom value selected", () => {
    const container = document.createElement("div");

    ReactDOM.render(
      <Formik initialValues={{ country: "int" }} onSubmit={() => {}}>
        {({ values }) => (
          <CountrySelect
            name="country"
            values={values}
            customCountries={customCountries}
          />
        )}
      </Formik>,
      container,
    );

    const options = container.querySelectorAll("option");
    expect(options[1].value).toBe("int");
    expect(options[1].textContent).toBe("International organisation");
    expect(options[2].value).toBe("eric");
    expect(container.querySelector("select").value).toBe("int");

    ReactDOM.unmountComponentAtNode(container);
  });
});
