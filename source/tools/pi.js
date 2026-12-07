(() => {
  "use strict";

  // Signals are listed in physical pin order. The diagram reverses the top and right edges.
  const pico = `GP0 GP1 GND GP2 GP3 GP4 GP5 GND GP6 GP7
    GP8 GP9 GND GP10 GP11 GP12 GP13 GND GP14 GP15
    GP16 GP17 GND GP18 GP19 GP20 GP21 GND GP22 RUN
    GP26 GP27 AGND GP28 ADC_VREF 3V3(OUT) 3V3_EN GND VSYS VBUS`;
  const rp2040 = `IOVDD GPIO0 GPIO1 GPIO2 GPIO3 GPIO4 GPIO5 GPIO6 GPIO7 IOVDD GPIO8 GPIO9 GPIO10 GPIO11
    GPIO12 GPIO13 GPIO14 GPIO15 TESTEN XIN XOUT IOVDD DVDD SWCLK SWDIO RUN GPIO16 GPIO17
    GPIO18 GPIO19 GPIO20 GPIO21 IOVDD GPIO22 GPIO23 GPIO24 GPIO25 GPIO26 GPIO27 GPIO28 GPIO29 IOVDD
    ADC_AVDD VREG_VIN VREG_VOUT USB_DM USB_DP USB_VDD IOVDD DVDD QSPI_SD3 QSPI_SCLK QSPI_SD0 QSPI_SD2 QSPI_SD1 QSPI_CSn GND`;
  const rp2350a = `IOVDD GPIO0 GPIO1 GPIO2 GPIO3 DVDD GPIO4 GPIO5 GPIO6 GPIO7 IOVDD GPIO8 GPIO9 GPIO10 GPIO11
    GPIO12 GPIO13 GPIO14 GPIO15 IOVDD XIN XOUT DVDD SWCLK SWDIO RUN GPIO16 GPIO17 GPIO18 IOVDD
    GPIO19 GPIO20 GPIO21 GPIO22 GPIO23 GPIO24 GPIO25 IOVDD DVDD GPIO26 GPIO27 GPIO28 GPIO29 ADC_AVDD IOVDD
    VREG_AVDD VREG_PGND VREG_LX VREG_VIN VREG_FB USB_DM USB_DP USB_OTP_VDD QSPI_IOVDD QSPI_SD3 QSPI_SCLK QSPI_SD0 QSPI_SD2 QSPI_SD1 QSPI_SS GND`;
  const rp2350b = `GPIO4 GPIO5 GPIO6 GPIO7 IOVDD GPIO8 GPIO9 GPIO10 GPIO11 DVDD GPIO12 GPIO13 GPIO14 GPIO15 IOVDD GPIO16 GPIO17 GPIO18 GPIO19 GPIO20
    GPIO21 GPIO22 GPIO23 IOVDD GPIO24 GPIO25 GPIO26 GPIO27 IOVDD XIN XOUT DVDD SWCLK SWDIO RUN GPIO28 GPIO29 GPIO30 GPIO31 GPIO32
    IOVDD GPIO33 GPIO34 GPIO35 GPIO36 GPIO37 GPIO38 GPIO39 GPIO40 IOVDD DVDD GPIO41 GPIO42 GPIO43 GPIO44 GPIO45 GPIO46 GPIO47 ADC_AVDD IOVDD
    VREG_AVDD VREG_PGND VREG_LX VREG_VIN VREG_FB USB_DM USB_DP USB_OTP_VDD QSPI_IOVDD QSPI_SD3 QSPI_SCLK QSPI_SD0 QSPI_SD2 QSPI_SD1 QSPI_SS IOVDD GPIO0 GPIO1 GPIO2 GPIO3 GND`;

  const docs = "https://pip-assets.raspberrypi.com/categories/";
  const rp2350Doc = docs + "1214-rp2350/documents/RP-008373-DS-2-rp2350-datasheet.pdf";
  const devices = {
    pico: {
      name: "Pico", signals: pico, side: 20, type: "board", adc: 26, top: "Micro-USB", bottom: "SWD",
      debugPads: ["SWCLK", "GND", "SWDIO"],
      note: "40-pin header and three SWD pads on the bottom edge. The user LED is on GP25.",
      pdf: docs + "610-raspberry-pi-pico/documents/RP-008307-DS-3-pico-datasheet.pdf#page=5",
    },
    rp2040: {
      name: "RP2040", signals: rp2040, side: 14, type: "chip", adc: 26,
      note: "QFN-56, 7 × 7 mm. The exposed central pad is pin 57 (GND).",
      pdf: "https://datasheets.raspberrypi.com/rp2040/rp2040-datasheet.pdf#page=12",
    },
    rp2350a: {
      name: "RP2350A", signals: rp2350a, side: 15, type: "chip", adc: 26, rp2350: true,
      note: "QFN-60, 7 × 7 mm. GPIO26–29 provide ADC0–3. The exposed central pad is GND.",
      pdf: rp2350Doc + "#page=16",
    },
    rp2350b: {
      name: "RP2350B", signals: rp2350b, side: 20, type: "chip", adc: 40, rp2350: true,
      note: "QFN-80, 10 × 10 mm. GPIO40–47 provide ADC0–7. The exposed central pad is GND.",
      pdf: rp2350Doc + "#page=17",
    },
  };

  const signalDetails = {
    GND: "Ground", AGND: "Analogue ground", VBUS: "USB supply, nominally 5 V",
    VSYS: "Board supply input, 1.8–5.5 V", "3V3(OUT)": "Regulated 3.3 V output",
    "3V3_EN": "Regulator enable. Pull low to turn off the 3.3 V rail.",
    ADC_VREF: "ADC reference voltage", RUN: "Active-low reset", TESTEN: "Factory test enable. Tie to ground.",
    SWCLK: "Serial Wire Debug clock", SWDIO: "Serial Wire Debug data",
    USB_DP: "USB D+", USB_DM: "USB D−", XIN: "Crystal oscillator input", XOUT: "Crystal oscillator output",
    IOVDD: "GPIO I/O supply", DVDD: "Digital core supply", ADC_AVDD: "ADC analogue supply",
    USB_VDD: "USB PHY supply", USB_OTP_VDD: "USB PHY and OTP supply", QSPI_IOVDD: "QSPI I/O supply",
    VREG_VIN: "Core regulator supply input", VREG_VOUT: "Core regulator output",
    VREG_AVDD: "Regulator analogue supply", VREG_PGND: "Regulator power ground",
    VREG_LX: "Regulator switching node", VREG_FB: "Regulator feedback",
    NC: "Leave unconnected", GSPI_SCLK: "gSPI clock · host GPIO29",
    GSPI_DATA_IN: "gSPI data into RM2 · host GPIO24",
    GSPI_DATA_OUT: "gSPI data out of RM2 · host GPIO24 through 470 Ω",
    GSPI_CS: "gSPI chip select · host GPIO25", nIRQ: "Active-low interrupt · host GPIO24 through 10 kΩ",
    WIFI_ON: "Wi-Fi enable · host GPIO23", BT_ON: "Bluetooth enable · host GPIO23",
    VDDIO: "I/O supply, 1.8 V or 3.3 V", VIN: "Module supply input, 3.0–4.8 V",
  };

  function pinInfo(device, signal) {
    const gpio = /^GP(?:IO)?(\d+)$/.exec(signal);
    if (gpio && device.type !== "radio") {
      const number = Number(gpio[1]);
      const lane = number % 4;
      const uart = [0, 1, 1, 0][Math.floor(number / 4) % 4];
      const adc = number >= device.adc;
      const pwm = device.rp2350 && number >= 32 ? 8 + Math.floor(number % 8 / 2) : Math.floor(number % 16 / 2);
      const functions = [
        `SPI${Math.floor(number % 16 / 8)} ${["RX", "CSn", "SCK", "TX"][lane]}`,
        `UART${uart} ${["TX", "RX", "CTS", "RTS"][lane]}`,
        `I2C${Math.floor(lane / 2)} ${number % 2 ? "SCL" : "SDA"}`,
        `PWM${pwm} ${number % 2 ? "B" : "A"}`,
        device.rp2350 ? "PIO0 / PIO1 / PIO2" : "PIO0 / PIO1",
      ];
      if (device.rp2350 && lane >= 2) functions.push(`UART${uart} ${lane === 2 ? "TX" : "RX"}`);
      if (device.rp2350 && number >= 12 && number <= 19) functions.push("HSTX");
      if (adc) functions.unshift(`ADC${number - device.adc}`);
      return { kind: adc ? "ADC" : "GPIO", detail: functions.join(" · ") };
    }
    const detail = signalDetails[signal] || (gpio ? "Radio GPIO, controlled over gSPI" : "External QSPI flash interface");
    let kind = "Control";
    if (gpio) kind = "GPIO";
    else if (signal.endsWith("GND")) kind = "Ground";
    else if (/VDD|^V(IN|SYS|BUS)$|^VREG_V|^3V3\(OUT\)/.test(signal)) kind = "Power";
    else if (signal === "ADC_VREF") kind = "ADC";
    else if (/^(USB_|G?SPI_|QSPI_|SW)/.test(signal)) kind = "Interface";
    return { kind, detail };
  }

  const get = (name) => document.getElementById("pi-" + name);
  const select = get("device");
  const search = get("search");
  const diagram = get("package");
  const rows = get("rows");
  let pins;
  let selected;

  function showPin(pin) {
    if (selected) {
      selected.button.setAttribute("aria-pressed", "false");
      delete selected.row.dataset.selected;
    }
    selected = pin;
    get("selected").textContent = pin ? `${pin.number} · ${pin.signal}` : "Select a pin";
    get("functions").textContent = pin ? pin.detail : "";
    if (pin) {
      pin.button.setAttribute("aria-pressed", "true");
      pin.row.dataset.selected = "";
    }
  }

  function filterPins() {
    const terms = search.value.toLowerCase().trim().split(/\s+/);
    const visible = pins.filter((pin) => {
      const matches = terms.every((term) => /^\d+$/.test(term) ? pin.number === term : pin.search.includes(term));
      pin.row.hidden = !matches;
      pin.button.setAttribute("aria-disabled", String(!matches));
      pin.button.tabIndex = matches ? 0 : -1;
      return matches;
    });
    if (!visible.includes(selected)) showPin(visible[0]);
    get("count").textContent = visible.length ? `${visible.length} of ${pins.length} pins` : "No pins match your search.";
  }

  function renderDevice() {
    const device = devices[select.value];
    const { side, type } = device;
    selected = undefined;
    search.value = "";
    diagram.className = "pi-package pi-" + type;
    diagram.replaceChildren();
    rows.replaceChildren();
    get("orientation").textContent = type === "board" ? "Top view · USB at top" : type === "radio" ? "Top view · antenna at top" : "Top view · pin 1 at upper left";
    get("heading").textContent = device.name;
    get("note").textContent = device.note;
    get("datasheet").href = device.pdf;

    const signals = device.signals.trim().split(/\s+/);
    const mainPinCount = signals.length;
    signals.push(...(device.debugPads || []));
    pins = signals.map((signal, index) => {
      const isPad = type === "chip" && index === side * 4;
      const debugPosition = ["left", "centre", "right"][index - mainPinCount];
      const number = debugPosition ? `SWD ${debugPosition}` : isPad && device.rp2350 ? "EP" : String(index + 1);
      const { kind, detail: signalDetail } = pinInfo(device, signal);
      const detail = debugPosition ? `Bottom debug pad · ${signalDetail}` : signalDetail;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "pi-pin";
      button.dataset.kind = kind;
      button.title = `${number} · ${signal}`;
      button.setAttribute("aria-label", `Pin ${number}, ${signal}`);
      button.setAttribute("aria-pressed", "false");
      button.textContent = debugPosition ? signal : number;
      if ((type === "board" && !debugPosition) || isPad) {
        const label = document.createElement("span");
        label.textContent = signal;
        button.append(label);
      }
      const row = rows.insertRow();
      [number, signal, detail].forEach((value) => { row.insertCell().textContent = value; });
      const pin = { number, signal, detail, button, row, search: `${number} ${signal} ${kind} ${detail}`.toLowerCase() };
      button.addEventListener("click", () => {
        if (button.getAttribute("aria-disabled") === "true") return;
        showPin(pin);
        row.scrollIntoView({ block: "nearest" });
      });
      return pin;
    });

    function edge(start, end, orientation, reverse = false) {
      const group = document.createElement("div");
      group.className = "pi-edge pi-" + orientation;
      group.style.setProperty("--pins", side);
      const entries = pins.slice(start, end);
      if (reverse) entries.reverse();
      group.append(...entries.map((pin) => pin.button));
      diagram.append(group);
    }

    const part = document.createElement("div");
    part.className = "pi-part";
    const top = document.createElement("small");
    top.textContent = device.top || "● Pin 1";
    const name = document.createElement("strong");
    name.textContent = device.name;
    part.append(top, name);
    if (type === "chip") part.append(pins[side * 4].button);
    else {
      const bottom = document.createElement("small");
      bottom.textContent = device.bottom || "Castellated pads";
      part.append(bottom);
    }

    if (type === "chip") edge(side * 3, side * 4, "horizontal", true);
    edge(0, side, "vertical");
    diagram.append(part);
    if (type === "board") edge(side, side * 2, "vertical", true);
    else {
      edge(side * 2, side * 3, "vertical", true);
      edge(side, side * 2, "horizontal");
    }
    if (device.debugPads) {
      const debug = document.createElement("div");
      debug.className = "pi-debug";
      debug.setAttribute("role", "group");
      debug.setAttribute("aria-label", "Bottom SWD pads");
      debug.append(...pins.slice(mainPinCount).map((pin) => pin.button));
      diagram.append(debug);
    }
    filterPins();
  }

  select.addEventListener("change", renderDevice);
  search.addEventListener("input", filterPins);
  renderDevice();
})();
