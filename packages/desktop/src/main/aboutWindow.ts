interface CustomAboutDialogHtmlInput {
  applicationName: string;
  appVersion: string;
  copyright: string;
  optimizationLine: string;
  versionLabel: string;
  okButtonLabel: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function createCustomAboutDialogHtml(input: CustomAboutDialogHtmlInput): string {
  return `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta
      http-equiv="Content-Security-Policy"
      content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'"
    />
    <title>${escapeHtml(input.applicationName)}</title>
    <style>
      :root {
        color-scheme: light dark;
        font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", sans-serif;
        --startup-page-bg: #f4f4f5;
        --about-primary: #0a0a0a;
        --about-primary-foreground: #fafafa;
        --about-primary-active: color-mix(in oklab, var(--about-primary) 80%, transparent);
      }

      * {
        box-sizing: border-box;
      }

      html,
      body {
        width: 100%;
        height: 100%;
        margin: 0;
        overflow: hidden;
        background: var(--startup-page-bg);
      }

      body {
        display: grid;
        place-items: center;
        padding: 0;
        user-select: none;
      }

      .about-window {
        width: 100%;
        max-width: 256px;
        height: 280px;
        display: grid;
        place-items: stretch;
        padding: 0;
        background: transparent;
      }

      .about-card {
        width: 100%;
        height: 100%;
        padding: 22px 15px 14px;
        display: flex;
        flex-direction: column;
        border: 0;
        border-radius: 0;
        background: transparent;
        color: #1d1d1f;
        box-shadow: none;
        -webkit-app-region: drag;
      }

      .content {
        width: 100%;
        max-width: 222px;
        margin: 0 auto;
        flex: 1;
        min-height: 0;
      }

      .app-icon {
        width: 52px;
        height: 52px;
        display: flex;
        align-items: center;
        justify-content: center;
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 12px;
        background: linear-gradient(180deg, #000000 0%, #151718 100%);
        color: #ffffff;
        box-shadow: 0 10px 13px -3px rgb(0 0 0 / 0.2), 0 4px 5px -3px rgb(0 0 0 / 0.2);
      }

      .app-logo {
        width: 30px;
        height: auto;
        display: block;
      }

      .title {
        margin: 20px 0 0;
        font-size: 13.5px;
        line-height: 1.18;
        font-weight: 700;
        letter-spacing: 0;
      }

      .meta {
        margin-top: 28px;
        display: flex;
        flex-direction: column;
        gap: 17px;
        font-size: 13px;
        line-height: 1.2;
        font-weight: 400;
        letter-spacing: 0;
        color: #303033;
      }


      .ok-button {
        width: 100%;
        height: 36px;
        border: 0;
        border-radius: 18px;
        background: var(--about-primary);
        color: var(--about-primary-foreground);
        font: inherit;
        font-size: 13px;
        font-weight: 500;
        letter-spacing: 0;
        outline: none;
        cursor: default;
        -webkit-app-region: no-drag;
      }

      .ok-button:active {
        background: var(--about-primary-active);
      }

      @media (prefers-color-scheme: dark) {
        :root {
          --startup-page-bg: #171717;
          --about-primary: #fafafa;
          --about-primary-foreground: #0a0a0a;
          --about-primary-active: color-mix(in oklab, var(--about-primary) 80%, transparent);
        }

        .about-card {
          color: #e8e8e8;
        }

        .meta {
          color: #e2e2e2;
        }
      }
    </style>
  </head>
  <body>
    <main class="about-window" aria-label="${escapeHtml(input.applicationName)} About Window">
      <section class="about-card" role="dialog" aria-modal="true" aria-labelledby="about-title">
        <div class="content">
          <div class="app-icon" aria-hidden="true">
            <img
              src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAIAAAACACAYAAADDPmHLAAAACXBIWXMAAAAAAAAAAQCEeRdzAAAQAElEQVR4nOxdB3xU1dKfc8v29EYSEkKX3nsRpYuogKI8bKCiomLl2VAU27NgQQXFBqLYCyBFiqAg0nsPvYU0Ujbbbjnz/ebcu0nwe77nQ0F8vtElye7d3XvvmXNm5j//mcPgf/KXFuWPPoH/yR8r/1OAv7j8TwH+4vI/BfiLy/8U4C8u/1OAv7j8TwF+JgwAEP468t+vALIMzBcXizHxceCLiwWPxwuKKoMsScCAga4boEfC4C8rZxXl5VBeVs5CQe2vogT/XQrgjfNCzXp1WP0WLaF2o8aYVbcuZGTXgoSUNIiJiQW3xw1OWQVZYiCRcohhRmCmSUqAWjAAZcUnoTA/j+UfPoz79+fCrq1b2a5t2/Dg/kNgmvDfJn9uBVCdCtRp0QyadunKml9wPtZr2hJS0zPR63JZA2wdhmgCSByBMQCTIyCCeJ3TcxIDFVRwulXweGIhOSUdGjRugirYxwCAv+wkHN6byzasXQ1LFy3G1St/gvwTRfBfIH8+BZBkgPM6t2cdBw2G1r37Q3bDxuhWFSTjLUZLNyGkGQAchQKI2S4GnIEkWUpBCkBvYGL+I5iIgNwy/pz+kRjoyITCyIjojkmEZm06YOs2HWDkLWNY/onjsHrlD/D1Jx/jwgWLwF8ehD+p/HkUIDEjlXW8fAh0/9s1WK9NO3QpihgsbnAIR0wxWyUxYOTKMfG7GEwaRXvQST8qf6djmcRkhaHKxJ2gI4VeGJyjqRtgGhqArgMCBxkZKIoCqsOBqTUy4KrBV8HwwVexnUcPwsfTp+GMd9+Dg/sPw59Mzn0FyGrakPUePRraDhmKKak1xHNc4xCMmDSbGZPEoAk5xXNjDJg16ExCQFIISZHByYDRKmAAYLD4JCsoyIO8vfvw2IE97PiRI3Di4FEoLDwBoYoKCIWCoEU0QGE+GDidDhYTGwtJScmsZnYWNm7SDNp26YJ/f2g8jBl7P/v4w2n46rMTYc/uffAnkXNXAbKan8f63/8Adr5iOPpUhWm0utOoIYiBpenKaHTt2C0qrNpPSZKYojJ0AoBpcFZw/BAc2bQddm5YBVtXr4WDO3ZgYf4JCAW1aPj377z/6q+L9YWijAYNG0K/gRezK6+9DlasuxqmvPYSvPD0s+j3n/Om4dxTgMTsTHbR/fdB20FXQihYIW2eOwf9xXnIUYe45BRIykqHxBq1IC41BzggSvZyTs48Y4AoS6Co5NgBBMv8sGPtRti0cAFs+WE55m7dCmXFZdW/Dk/zNC3jQk6lCbhzx27YuWM3vvL8RLj8ysvZS2++AZcP+xu7f8yd+M3seXAOy7mjALRi1+3cChpeeCHsXbkS1n70EfhqJPHMho0hvVkzyKrXCBIyaoLT6wVVdgBHssyV7wbFIYHMAML+CrZ3+UpY+80cXDf/Wzy0K/dMnTJGlYBWJRLOAT796HPYf2A/vDR5Cntnxkz22Scz+P13/x0CgVDlGxWFSU2bN+SHD+bByZOnKORfVwHoJh7ftgu0iAmtB12OfR95HNLqNgCHYgVzTKeDODBE4dULUWRQFHL8DbZr9WpY/eXnsHbOLDyy64zZYJaalsIya2bwjes3/xJqiOtWbYBurTtA7Tq12NC/XSU/+8Jz5sTnn4cDtpNoGAjlJUHHtPenG69NnswXzlsI8FdXgCYD+2K3W29jDXr2RY/DwXQTEAml000GMqBqgvhJt5w5CMkDKMnLYxtnfQE/fvQh7lqxSszAMyzsjvvuxpNFxbBx/WaMzvxfEDyw/xA+++SzkJqaLOXUyeCHDx2Ogkl8/4HD/JsF38qz587FoZcNwtmzvoG/pALU7tyO9X/yaWxwQS8Ro5s6h0hQB1QIrWNWXCZuNAPJIVG4x45t3wY/vDUFV3/6GZbkFZ61c42Pj8Wrrr8Jly/69pcOsfyQnylGQUERLygoikakUTEWLZgvBSMcXn39DVi5shkUFZbAX0YBVLcD+jz5OHQefRe6XC7QNU6ADNJNkiRrkafJQkqgOCVADdnOZUtg2euvwdb58zEciJztU2at27eD5ORkdn6fPlCnbjbs33f452vAv1wVfvYaeQ8QCoWhZmYm69K1E876at5fQgFY6nl12eD3pvPaHbuAaYCw+xSnixejKB0CKC5ZhHp7li1mi//xLN/y7eI/4nyjwpq2aikCjqSkFPbIE0/iiL9dC79FGjdtjHFxsYRJgMvthj9AzroCsFo9uuLQmR9hfHpNCGsCzBEPXj1+d8oC5Nn70wr87pmncMucBb/685NrZWKorBQCpYHf/dyT0tLEeYY0EwYNu4b9tPJHnPram6f9gX36X0yWjoUiBuzbu09u174VLywoxIMHj8J/owKwBgP6wuCPPgFXTBxEQjpIsiRuKOPIUAKUZAUcCrC83F2w7KkncM37M3++bIIkM6hxXn0ps3ljPLxuFebnngCXz806Dr2cZTVvjDuXLoMt3y49E+ePumkKs0T4Q9gANuGFl5m/rAw/mvHxf/xhLpfC2nfpghTcBENBBDDYw489hXfcfCucRTlrCsDqDegDgz76DB2+GDA0XWD3ZPJNiuuEnVdY8GQRLHlpIvwwaRKEqyVYvIkx7LwLe8J5vXpD3e7dwO10wad/vxuKD+Wz3neMgr533gV7f1jBP33kUTh57MQZu4hjhw+TRaJglKITlB0u9tK7M1hmTi144Yln/xNgiSUmJQJB2wQkOVQnq1O3Lo9PSoJQqAov+G9RAJZ9QVe4eOYnKHljQNd0C64Vdh5BdqoAJsLWzz6CxeMegsI9Byvfl9WmKXQecQM0G3AJJOTUAQ8Ayz96hE/qfQEEy8pg7Pz5rOmFfXHG3bfhgpcnn+nrwK0bNrKASY4qRScIpmGiLMnwwIR/SG06dMKH774b9uce+Lf3Q/xDhBQ7ZPB6ndi8VQsoKy6EjIx0KCoq+e9RgLSWTeHijz5BNSZezHw7Rw9cYuB0KFC8bzcsvu8e3PH1vMogKb1xXej38KPQeMhQpNnONWAmByjMy8OJ3TuDNzGW3f/9JkxNzcTJ1wzD5R/850vwaQhuWbtO3rltC2/SogUYFNBTxpFzMCLALxxwKZvbuSt777WX8d1XX4OiwtJf/Bwa/9KTJayksBCSE1MhonEYctUIXPHdLNa1W2fcsmUH/DcoAPOkJLL+H37M3WkZYEasZd9AAFlVQJYZ2zDtLVjywAOsIv+kWDoVVYJe4x6A7veMxVhfPAsTJkDGFoHRax+PGYWKQ4Z75y7C5NQM+Gz8Q2dr8IVomgGfvfuW1PSV17hhq6tIQyNARVhHb2wS3PfIE2zo9TfAZ++/i19+MBNy/zkqiYFAhC9f9h00adQEAqYJNbNyoEGjVnD0yCHw+TxQURH88ytA73ff44mNm4gbJ1OAzxEkl8oChSdg2T134rYPPo0eKyXUTGNXvf8BJ0DIMAG0gAlMpUnGwOGW2YZPPzZ3LloojVuzAVPTMtiGhQv4lxOegbMs5kdTp7KB11wPLdq2hXDEsIgmglzCAA0TNAMwJT0H7nl4Art5zFhYt/ZHmP/lZ7B0/iI8uP9I5b2hf16d+AIbOGgIXQ9ENANat+sOyDU2Z/Yc3LB2759aAaT2jzzAa198CWgRg24NcMZAcaksb90qXDjyeijcurvy4OQGOfi3L7/iWU1aMrqpZBvpfwEEMibpEQOXvTIRBj/5D6x1XhMWDms456kn4A8QjIR1HH/rTeztRUvQF58IetgASZwv2XMb3iFF4ICKwwtdLuwHPS7sx8pKStiGdT/Bt19/hSu+Wwq5u/cRkMRGXTucffjp15xIq+GIge069mKT3nif3XztCNy+veoe/akUIKN7F2w97nGmGaYg4DFJYqpDhu0z3sXFt44GnVA8K43GYtOTYfjsuZjSsDGEQwYwmSJC8hGs+ykpEh5dtw5jkuPYBTeNFjjR3lXLcccPK+FMiiRLzO1xYsD//73ybes2wT1XDGHPfvYFJsQngibMG6m5jQXbCwJxDg0L5EKnNx66974IevW+iPkr/LBjy3r4/tsFOOuLz2HoZf3gsWefg3YduoFhALZu3Un6duky6brhfzOXLDojIe2ZUwDFrbJOE19E5nAwI6KDLEuMmDhrn3sKf7x/XNWBljPNLpo8hSc3bCxuokKkPRsypXibMj8KAzy+ZwO7cMw94HY6BZy+ecH8M07b5iaXOw3oy/2lfr56wZKfv4wrFy+DW/r2ZI9OeQuatG6LRCTnmhld7UTSitLTwkcQiUwOmgYQppXB6YO2nXtA18494K5xj8O6H1fAwnmzYN3q7+H8Hv2hQZNWPCWlhvzJV7Ol20aN5J/M/OxPowBSiwcfwuS27a1ZIcuM0nY/3nsnbnxpkhX+MEBfRhL4jxVD21tv4o0vu1yYCWQSRYNWwsRaSomnKT7H4XVCg/bd0dQRmQp4YN16OAtirPtuufrSD8ux6w9LYOYzz2LegVMRuu1rNsH13bqyobeNhsE3j4ZadeuJ1YsugfiI5MtIpllJNiRBO3LQhTIgEPjVpUdPOL9HTzhwMBdWfr8I5s39Avr2HWS2bd2Ovfvhx8zpcOL70z449xUgoel52Piu+0AzOCV0gEkAP951G2yZNFlcfmytTNbliUdh8+TXUSsLQIf7HgCaOSIDZMHB4j5F6dgEuES0AEvNqQUet4843UwPRXhZQT6cDSktKDbeeeDv8NRXc6Dz0OFs1ddfwA+ffYK7Vq+DsiIrzAsFIzj9+Zdg5ssvSx379OYd+/bGOo2aQHJ6OiSn1YCY2BRbn4GZdj6IM2Dc8m8YQ0RHxAAXMBaXVR+HXVcfjhzaD/NmfQw7dm7AwUNHsNfefJvl5+fjt/MXndMKwFqMHw9KjA+4ZjDFocCasffS4IsX617Sj/V+9x1WuH4THl+1hTUfORxja9cBTbMYvdGJL1VmAWkWIaCsshp1WxBcbC0LyIHT1Do7giu+/oa98/gjcN34J7DfdTeyXtfdyIqPHsaD27fC4e3boOjYIagoKQctpHMAHffvzQWuyIBuB3hSUsQdtu2VGHyb0liZNSTnmIBgUnjkJrh0gJSsOjBqzEOwbuVS+GjGFLzqbzdIk99+F7u1awvHj+efmwqQ2edCqDnocoJIBcCz6ZknYdMLL9JLrMWYm1m3ia+AS3HikimjxEg2uOIqECQfe7ZHZ36lJ013iV5VHOBxuREMQc1Fh9fNEjLS8ejOPXCWBN9/7Ek5qWYtc8ANN2JENyE+LZu1rpmNHfoOiA5qpa2PPgi44iaCzs1KRoP9D9Iz9Af9LwbeMg3i5QoJWJlp4lGdQ93OF0BmVg5s3bqWd2x3AXv8iafwphtuPCcVgDV78FFG9kySAXM/mI5rH3qEnpda3j1a6j7xNcI9eaCgmOetXs1iMlMgpW0H0CwwrXIFIIl6d9EbS2eoIs0TsSIwB5Oxdtu2sHXJ93AWxXz5ppuYEYmw/qNv45TCDms6KLSmyxb9XLILSapfi/WTdDtZ9wAAEABJREFUEWpsF51YTg6qskiDc256FAQf1TIgQMBECNBHUno4ggAbIzqrmV4bGySmQFkkAoOHX81ef30Sbtqw5ZxSAJYxoDckd+su/sj7fimuHHWTYGvXv2qI3PX5lxlSmY2Dgf/oAazIK5Kye3QBNSEJTaxa/knMaqZApIiZFL2pVsaIAVV5QZMLe8HsZyfC2RREwFdvu53t37ZFGv740+BLSUIe4Ywyg0I5aZ7TuYoTrfY+e/5TJERVTcFQSD66eVPzrLjYjg0z6mXEgRLnkCBdZpDBEIrDCKtOAiw8gdK6Yoa4zzQhoHhYUwnRo8ps+HXXwqYN951bK0DdO8YgyowFT+TjTzeNBCOkQ1y9bKXLy68DBxXRJMRMgkiFYMCiJ6MGoCwxrhvIkIFYJKMmoBo3wP6dLAEdJm6moSPU69SV1WzaAI9uO2tmICp87pSpbNOSJdKQhx9inQZezrwJsWIpN2jaIrcU2kYGKXVN3EUZQCopLcf1C2YrG+d+0eTyyy6BJr0u+0RmcqlGxU0ITgmglQtgQjyDR1MZ3FFfgZ8Kkb2cy+GHI4hI4UU7BOjcoyc4HLLwnc4FBWApXTtCau++YKLJ195xC5Tnimye3P6pp8GTlgZ6mKa/zfex4nwm+TxiYKkmz7pVNiwU/VCrcqfyhtI6YSsHosmZK8bHet91t/nejWc1dx4VPLZnnznpuhvgiwZPQ+erroRWvfqxtIYNwBsXh6pMhWaIhq4xf14RHN+5AzYsmI8UPRCz7elpMzZ3vrA3RkQ5G4oRkAAiMsBmGeDFIMBhA6GJCtCzBoNuqRK8lsvhiVUG8DgEyK5dFzKzs+DA3sqs6R+7AtQaMRJUSWV733gND33+NT3Fktu2kGpeOgQ0nSJ7ayANlEGJTxaDqxWXWmGeBZtVhn6VHmBUGyxIWDiLBKpEHQRN56zLNSPYqhkf4s7vV8AfJcf27MPPJjwNn014miVmpEJCjTTm8nmolIyF/H4oPnocyovLxJU07diaPf/510Z6ZhaU6yaQmpBnU1mpDBDiAAtKkC0IIwMnQL9YGcakMH5nIwlSFYQ71xvcSPN6ISUl5dxQAFd6MqQNGgJlB/fhloceij4t1750EFOcLuRhnSFjVJeH3OToysxivlo1oCw3F7RwmNJ/toJEgRK0fQDLJSZ8QAAqUafZPg45oup0smtem4xPdusMwdIK+IMFTx4vAHr8E2HNurRlz86Zz5MSkiFg0+CiJW12MbJ1vQI9xOviGejlJszcbuKCeIBHz5PgproSlGgI4/I4mRYLMf2jFYDV6N+fuRIScc1tN4FW4q98Prl9eyuutehTYkpzzpmaEM8yevTkuTM/lP1Hj4CvTn0wTdNyouyBr/Sg7V/oeUqMetgp/gFqYRMymzaTr3/nXXPKkKHnbF+X9NpZ8PCHn/KYhGRR0ErgGIkVGFaFkNGoRwbIjGX4VI4Md2cDXLvZhAkbOUAbGYY1lNnyfab5bXnwd0sV/7YVIGvkjZg3dzYe+ejLqk/0OJi7ZpaIg22GL7nJjGp6CBmtd9PNfPf0D+HE8qVQv159gn8rnQDbe6r0pKPBczkDSBIOAFiZIjusCkVMaDv4Cmn4lFf5B7feAeeYMCoBu/fd98zUWrUhbKfE6Z5U5xKc+g5xXR+XIIzxAbSNZzCnjQQdV5kwYb8ENRoyvKaOU15er25OcMeGrX+oArCYxvWZr+F5fGXvC099gRw9AgPoWggMoRjONulGxMSUTp1ZRq8ufM9770h1RtwkYqhKlCS6xFdfHhGwlFmVYUp1U2BD7pEIl86/5XbCnflHt98OJjFOzhG57N57eLMePQWLmFLGdNKVYJedLKLw0Vr67RUAYX8IYFgewMQUgFY+BlObS3DFbg4PFUn4eApnD06eNPmNxLj4YzOmfygKaf4QBUgbMAAKFi+Csk3bT3nBCIVBKysBYvmKmS9GChHpSkUtvyy1fvYFc2GPbnhs8QJWs1d/1MOm5QNEXYCo2KMcAkBiyaXQDbOfFx8qlIw8bhO73zyaJdStje9fex2UncVqoV+SGnWy4LL7HsSwYV0UCfkyZP9FTGQrQeXyT6CnrQQGwNIAQqdCgIYeDoqDgTNdYqUc2N9Pmtg3Jq3m8Lffen/fzTfftvzRcQ8WLDp9FvTpK4CvcRO+97nnTnlSUiXgOseyXbshsUPn6Epdad/oYYYNSGzdkbX8xwu4efw4ltKxB4LDxWi5iJJF7axQZRKNEid5CCzeUgDhVIiZE23zggCRkCmd16s/3rV8JX5xx2jc9vsnTv4TYf3vuANjk5OYFtEJIqnEeoXXb3Uk+X8+QDkChCgVbmlMRFbkLQ5aUAHAgcBcuh5xS2y2waS5GkCj5m079J01f/H2h+67a8PLL74KZ0sBmCsjDUNHDmPZxkpIUk3u3F5KaNUikvv6WzxvxTK51nUjrOXNyvyj4P4DEwuBoRnQYPSdULZ3N257Zjxr/tRzIj1affrTTK9MrVJmDgGKGECy3R+ClCKqYdG8ih4xIbFOPRg5ez5b/e5kmDduPPrPfr0dJGdlsE7DR2CY0teSBCbn1vJukUVsWLNyJQMdAYoRQZcYKGQOFBlUGVjevgOwffF8lrtuDRYeOghhv59RR4rUlDSzceNG2zp165HbqVuPbi9NnFS/ML8w98MPPz47K4AnJxsLv60skGSOhNiYNh98GCletJAK9vjR2XMU/7gD4M3IAc6tIM6aqbRiEwAEyMMma/rsJMh9+Uk4MvdzSB9wOfCgYQOrlX6ekKjnfwiAxVlnbYFGlvNIbyHFIrQQKRnFgEldRt0BjfpcDEtffA5XvfseRM5iLWHbQZdhTEoy0KUHivNJMyExLQfMaCcqG9umyUB4XgEChBkVP4vKZ+YvKcZZT47H76fNgIpSWhdOFTK6S7/+hr0Oz0fqN2qw+NZ772s45uFHnfPmz4+U/Gf9Bk5vBaB1vqyK0+dr/Ow/ZF/tepI/ayf9jeGCEmPvG69KLZ55EXnE8upFQQWtBIyKQSzngIMM9e4Zj3lfzmDF61ZAUtNOFDZWZgcsVlCVU+insmoAqB+NFu00arUcgt34CzGimRifXZsNmTRF6njLrfj9ixNx/cyPQQ9Rs5kzKlKr/pdQxMO4qeO27+eyln2uQLouO/YX5xi9NkIwyqMRgSxBeVkJvDp4IOz84ad/9z1CMXJ37oF7bhy1f8CQy9TmrZrD90uWn2EFYID+XbvADITpL0faRb3dNUfexDUE2degMaixHtDLg+buVyfLNYdezeJbtTZ5iBY5e6Dsxk0EAnIizSGDGpdei/4j2yDsLwJHfIoouvh5M56oHCO6uQRQgxJD0SxbNRJJ1OGi2UWrAa0KNRo1h6veni71uPc+XDftPVw7YwaU5Z2RPn8sLj0JajRpLsL8DfO+gkBROfji4ykCopaEFiEk2o6OAVSgZQJEOzuZsU8fvh9/xeD/XPS5X3xtOF3/8XiehgIgoF4qBp9AjZj648ZTrzXEiCG7c3LUhHZt9YIlP4ARiBib779X7jbvW2CyQnlxkQ6N2nRxM+yYjnMTnLUaA7F/iS7lsJFA8R32zYpWDdMZ7EPijlr+gC7CKIt1bOXXo35n5Wcg3XwuIaY2bAaXPPuidP49Y3Hzxx/AijffxBM7f99uIil16qAnNVUmQuzSt9/ES+59kLz6SpMvyosthRUrAYW3IhmmSKzw8GFc8/Fp1zkg1VCcTSDIlT7kMkdcpy6AEUMSZV6y4soefrVQALrWE4uWwaZ7x7BWL7/B0CBeJNlnmwhB7TyYJG6I1bXT+ltnjCjVosmTSKtEZ3aUJGKVFyDVzjRkACnCa47GhNGQyvqDmLrRdZdMEGo6UGGaNzkdet45lnW68Ra2a8Fc/OHVV3H3978Ly5jFZ2Si4pTx0Ib1/MimzSypTj00OCBVO1evgK50cu1cB/1RnHcEQlWI6tmQ36QAvmwCYKxYXNxrrnNX+mVDgjHPPWv6rYoYnjvpTabGJbLzJjwtmA5oWtawkiRZDQYWf9OSSAkfiosRqB6wUqpoNVZMvc3yB6BG9DOEdlV9thj0Sj/C4u6L95omRjTqPxADbYZcBa0GXi7tWDQXl7z4Au787jcll5gzJkYM7K5lS4i6xpxenzBVUUcmiv7Z1808ABjNIDCnGySFnU0w67QVwJHQpb07oVt3QM0UST1q2chNLjkSEn1NHp9QturK4dFjcccTz7BQwQmp+Yuvc8nlBsOgYhErjosmfipneTU+APntBHQRQOKohpaJD7VMA5LbSX5vXbtEy3IIWSXChtWoVyTRRhTib9MEIiQrKLEWAy6Vml10Ce6cNxvnPDEB963ecFo3xrRKyM0D69cwJilU8y7YzhD1f6qBP3SuXoqqyBE0OMbVrgtJdXKgYM+/LTD9wxXAm3HFUCarKvIIzUUiwls/DJ17sob+LVKweGF4/1vTo8fzA2++xwJ79kGz16eAp1FjZmrE7zQqHbfoJKEbRG0bo8kS0f6XwiRSBMkyCz/PplHvrRJbCRKst0VZWJUrg41JiFwMKZLg7LOoPUKRn5dlxlsOuFQ6r2cftuKt1/msx58Cf/EvFnn+M0GK1SnwKTpwBCOBAIaDFeBKSLCILbYINLDqPSyNHGvOQY6LY61HjMQFDwo63dmQ0wsDZbfqSe7VTyKCbhX1Tdx1Ac2aBve2fOU1M3wiTz8+p7IFGhYs/QGWd+nEGj75BNQcOQokl0u0TGOG9UH0GcSeaQCARZQD4AAGPeyBEp4zB5BJGdBeFWy0qBQAqVogEwByyEGxzUT1UDJKOyeJ2MsxZRndtkJQS1gtaNX997vjPtZ6wGUw7bZbcMv/Lwz5JcGiA/shHAiK9HfQH2KlhScgPitLnId1hKWaspUDE+GgB4HVZgwP6gitbxvDtnz8ER7fvOOcVQBnTMvmDnf9hjQ1JatTYuWNtZp2m1xSVG9ch5mf+jfdfmvkwPSP7Lcy0ErKcettd7Kj06ex2n9/ABIuGoiKx02wAGLYBIov0iRgfRRghSASQVDCrJRwiBpB2itEhAsWNTPIgtgDaEoAhxnAcQTMtH0D9WdQdDW0EUlBqJEMKZGHAcbaZob6yEciACk59aS758zn8555Aj979FfVImLe9l1S/p6d6E6MF08c3LAOclq3s0JfCxUVWAeRPykSoGiITEQscSiR45GYWOj90ivwQZ8+Z8MXOC0FcCV26a7IDsXEkMGYRAiv9QL9ZrkDZAtMSfHExXSYNlNJ7tw1uO2x8Riqir2xZM1GKLn8Shbboglk3HADJFw6iDmzcog8wlcisBoGQDJyjAFk6TTIEjAaYIKAaUWg8M+wHUa6uXQThVUBgLDEWBAACWDx0EoR7RxufXUljMjtZ0TjaAA4SZ6tBJDMAIh+pWukyQoMeWSClNawIZ96/UjQ/g2QZGomrPlgOkuokyN0buu3C6DrjbeCwRgqgJaCRSHhyjOyVio3MNsLUMkAABAASURBVFZX4+C9oBeefP11mHPzaDgXFcAd176DILqK4Mtyr6PYLZlVk4ZLOGKGSTrhrDtqtJI2cGDkwFtTtcMffMj9VV00sHzzdigfcw8qjz0G8d26QVzvvuBu2wnn16snXZoUjw7qIsapa6QN/Nj5dNEqnlYeIl3Sz2g4SeXkABhjx9xmdTMQjRLsLzfFGdgnYgMyxcTuITyfgVA8r8mlMGfQbehwyRefgK8MHYqhsn/ZgIqvem86y+nUSvyxY/5C6fCW7Ty9eROR9ZTtHIa9IojwpDJRRhxBBCnH4Dhs1K0QOnaML57wFJxLCsBkp+LyndfEauTHRE5GhLhVPZsFRV40caaMHpgoUe2fIy3L1ezRJxwN7rpPL/h+iVGwdIlZunEThI4d53ppGUQKS6Bo1lzxIJRnZ2Y6HmrTio2a/A54aqRBJGwymqn0tVH4NzrA0RkU5dhV/n2q/T8FKxCfgzb/4GfP03tPIOBJBlCTTAlD1COm1KLPReyeWbPMFy++BEK/3MABgyXluHP+97QSYiQQxkUvPAXDqeEVMAgDAjWEsyMTKhezKPC0ekrCDUGNIyQaKN/2+JNMKSs3F7xyWpm+XyP/OXToTEtxuNIzyAG0M7aVSdxo+QuZASl6gaQdQlMMg0I6xtwxavrAwVKtgYONUCjAj8/6DA9OfQMLlq+2jLIAyhHMw8dx1+HjMOlIf+maD2ZARsMmoBOiwoX9tGsHqx5mNVrxKYNe7fcqmtqpyy/+DG7GamFoLgCSL9IQAdyaic3P7ynd9sEMPnHwkKrY8p+IdS6Wvq6e8ZHSbOgwo8XFAwWLicT3s4qoqP8UdRbDBhFHJfnOF19mUqDCmPf2e3AuKIDqrJmhKnFxiAZxfYRYi4HlYQmUx0Zuq+/SISFjojAGVAlNXTf3zZyh73lxIi/5N/1wDq7byF/q2pUNfvElqcU115sSNYc2KJ3IxQyODvwvDerPFUUsv1ESJlRJ9bGs5KfbxJMiRKgAhnUY8KywKbW/dLB0/eRJ/L1bxvza+2bOvvcuKbt9J+5OSoYKag0GADHVACGLFS2+W0we4auYHJmkKKPfmCpxhtqCt6bBH64ArowMiakyxwi5ZEKimVnLvRIt/KVoypsYXdZdpIt0y0bZti2hzbffahR8vxKY59d9f0VRKb5/7Qhs+OEHrPuYOyG7V1+QHQ7hE3CBLFphiFjSfzbw1VeL6lyDn898rAbRRsV63RoRKuAgVaWFv65usn4338EOrFmHy959/9dcAhbs2S8tfv4pdtHzLyHnDPwM6TMhEQBtqluULUZpbeFPi3Z0homSqii3T3mLg8aNBdN/1fedOQVQU1KiQJYgadJ/VTdPcDarQfL2KoGMy6qsHZv9VWD91cNR84fk2NtG8fCCb1Dbd/zXfjff/e0S2P3tEpbVvhVrdtXfIKdXH4ir3wAVl4tmEEYH3C7SsXFgkR0W9tdOFEUZN2AhkZUKal1DNU6ixTqy7JlN2ISDgIRPYDMENvz5iZC7ehUe2/7PK5ROqXYBMFdNmcKa3XAzpJx3HsgRkyIYpP4jSVQ6b4eFwjkUcZUFrolScjIHquK4fepbzO8v1X/8cjb8UQogKzGxIr0v7okIzqo4bRahU+Q86P7Tki/TTXQ45eDRLz+tWDvkSrooR8Lb0zgc2YL6rx/86oJH1mykBzAYC6nNG0NaixaQ2qoFi6tXD91p6cwRnwCKNxaYqgK6XQi0M5Qgjlh1BkIRyJaISiXLjSEHks7cWk+qf1u1PIOFImIxIKzSDWibmMxunPIWPnFBD1EJ/P9O9GdPaYEIbPv0Q+j26BMUsoICTCjrCStkRcpukm8gCC68Go+UAVB20Sk7XHdOm86Lj/c2d61aB3+IAkguNykA7aZmpfetdijRAlnBdxEOoOiVIsmSSw4VbthQvv7a6+hFNWHyO8zs0AH5ey9YQWNVgP5rRcq8sBOkde7K93/xNeRv2SEeMEOATWKYZBlA9XpAcqgge9xMdqgCm2CyBJLbCbLHha70DPDUygBPRk3w5tQGd3Y2uFPTwZlWBxiTK6FaO3K0HDah9RaZJcgQV2kGa9etuzzg3rvMOc+99GvOHffOm8fa3j8OqQWajlZRIN2YCgAeZCAlEAWeiEHVw1SbABPRTHDHxLtvf/e9wP2dO2HgtxfE/OdhoF2WInZhtBZXsXTZ/oudurcmEcGEekUkXLpxzGg0A2HFfc3VivumkXr5MxMk5vCZ5NGfhvCCNZukzi9OYm0fexqKd+2A8l07oWzfHqg4fhTCRcUQKSkDMxgA2e0B2eUCNSEOnGmp4MnKAXd6TXCkpIIzJRmkmFhgDheta1SsKnAAQ8Su1vZzgrxp/4w69QLksI1cBJCv0bnUavxjbNcP32Puqn+bQGKl+w9ARUEheDJrgiF2xQBw2bkPE4AXAeilAEoGQzlO3Er7vtskh5BmStmNmrqve+654ORRo88+EMQNXbL65VreSpTzb694shh8sgN001xS8b6p0/SKH1czuUaKwzPuaYZEgcnd7nCe11T3L111WmetV4RwydXXSAO/W4FJTZpjYpPmIuS0zb6FF1BAbaf+6N8oXlDpAIq9Ja0chLBXtgEW6YxqzmN0e5rKjKSFRlY6ChHd5Hs9sdIFU6bisa5dIPhvuIemroNm6AKdJAnZo6BUcQQwAqAfQoQkBmoGo13vKglPYnUN69zRY8SN+rIZH+g7lq88qwqAPByylniR0LBnvo2u2kUdlkugyBUF+Scrjj8nmjmqrjvuUqScLJMfKQazuEBR2nf4LSeOJ7ftwmUjhsMFX3wN6HCBGTaRICmBGIrbJWyQzSsnx89yBMUJCo8Rxdlz8gNIAarxE6LFKVFAiR40rETZJrvtYtauZHapA5Vq82DLNlK3t9/CRcOu/ZfwgDczA9TUVKDO4xQrEZklZKeFo76UOE0m6QXEGELwZBDL1d78VJwnR3Q6Vffljz2mT+jZ56wqAKF2lIyzfUBh6+l65VPOH0Hzy1BxbP5sU993WJJTE53uYdfSPiAcwgHgfr8q1a8v9v7B069z54fmfsuWXn0VdHl7OqixcSyim1Y3DptqdgrqF23kGA31bDpxFIyp3pxCABZ286ooezeKNWi2IlC2kew32WqaAaGIwROuuoZ11E1YdeONomXcPxFWd9hwlLxe0TRbtj8zgqRUVWGocKSsIMIoZRA2Ebw17QYkIomEwMIRrjS6oKejWa8e2tbFy86aAhhaUYHlBFq7pAk6tl2jIRwC+zm9hHZw+/Jzeo/qvOQyRcmuCajRxk8MMRBUlTp1FTUn29B+G/kBD30+i4Xz+rFO77wH3obnganTAJpV/Qaj5Dv7DZWAUPXBFrNesggHdjzJgwEwuQ5McdtV/Kd+RgBBNHeKpVb3olIFwQgbmHnN9XBh/fps6yMPYcF3P1RHC1mdv10BDe+4G0KUxaq0myhoasQipgUsalnt0yJUVSuzJpgnm/bAtntoUcsImcme828cdVYVQIscPwE8YkgUQnGx63Jlqt7yCwDCFZKsBfPytcja1fQehzLgMlopycYqLC5W1IchqG5P795+bc9U+I2C+T+ugnmd2rMmDz3I6o68hcmJCVbtgcYZVRoIWEpkjixVtWw4EwNO0SCdthHWoGL7TqzYsxlMIwCurGxw1qkPSkK2XZIe/TZ7o2mqZUIJijmCBxnEihATRVPs+PZdoNO8xVCxeQOU79oOPBiEhCbNILlDV9HqQzcJE7cpcDStOUiETdj+hgg27PWD1FK0VDhJG6kAxCTZeQPyVcMcHI179JTi01N5ad4/LU3//RVAO56HRlmZrCQlMTBMzql9CW3MbS2n5FvpZSroka0bTONEkSSlJjocrdoyQj0YN1UpLoZJbq+p790TGzPipoqyKVOtHO5vFK3EjxvHPgR735jKal1zNasx8FLwNmjEJJ8XFdVKutj328JnNI1F8vKgYstmKFz0LZStWwOOjAxIvuJyiLtgIDiS0oV9JqRRaLfNLoxCnMIs2PvU+cUWtgw8Np1dC+nIVQliWneAuLYdoh3F0dRNQX4Vgx5VRJohtnNHUIK92blV9WZD3ZK4wyycD+B1Aiheq1cSAURSTFqqo16n9uF1X35zlhSgqNiIFJ5wyClJIvtu59YFp5f4HiHqmMpA07ZvFl/A6tdTICUFmdVER2ZuVZbr1NW0jeuTfA896vFdclHA//Xvt1uWf99Bvu2xJ2HHU0+Dr0E98DVowLxZtVCcL/X2LzkJoeMnWGDXDgjk7gbmckFSv/5Q56lnMK7LBaLHHw2USUuIALKjzSqqOIZRbl/UllB5QzklsBQAd3Qbc4pW7DZogoZm89HES/ZnEdhLaJQoCiJds0yoiDrtmW8VVHEkfTFMYOEChBjyB0SkZR3vqNWm7VlTAM7DejiQuyfG3aQJN+2wj5YjckwojA5Y2myY1patqlqvviw5FWRBA1Ei9gi4nB26aJHvFtE9SUq4f1yw4pv5iL8z+4XrHMq378HyX4Bp49u1wLpPPgWpl18Jzuw6lscfpoE3bPNcxRuwxtkyzNGoQnQFszlmUQDEb7cCdZJTUC1JUq3zTRV1Kurp0fYJlm23gD+C1tGiPUb9Qmq3LZKsDIwAglFBHfTtQEcHcKQ2aXxWCSHlFWtW10i6bJAdSFUipbT8GyFSAA6mcfyY+AIlp5akSFHiODDUweW8sHdpcNqbplFc5HV17JSYMPbe4pPPvABnUKTkfhdCwvk9uKd2bfC1aAme2g0YczqoszsYQR24RdWpyhnYsa1wCFWaujRa1BQQkNEeFipt+ke73RBp0RQjSDeigia9RM6O6AUrvtxqe17FBhYi0EXG3CjKv2k20wLBdSqyjtbFWui04LNXmx7kYDvFe+h4BMWbVuPneYczqgCl5at/YmigzMWEtiIv8lapuaGJTEaTc7NMFCkqWCPVIvFSUSBdGDcVpUFDJqWmh0NLF8U4Lx9WI/6RxyPhtWsrgovPWPNH1ItPsoQu3VhStx4CKKIdXzBsij5/woaxag0tJBkYITUWQsfM4pMQOXIAtAMHQM8vYJKJwOPimCOnDjgbNUU5PlZwypDrYBoMQjKAR2x28bOegdWbYVuwsiPWHuwofkJcIxVAjrXhZztSoTtNKXWUOPAgtRWjPtPkvCJwZ2wcU10qaiFRYnLGFcAf2LJFj+QddajpNTkSrdcK/QhKZSaZL9MgwEh8gRSXYC9nxBOztoFgEovxDru2pOK9t2NjL71KZm5PrbT3pu871rtnWDszGz9j2dpNuKb7BZDQrTNLve4aiOtyPnNlZqHs9YpeZGJ/AipXMMJgFBRCeF8ulq9ZA+U/fI/BrdtAO3YcqMTnFGEAzrq1WezFl0DKLWOQFALLTIjoAKoS7WxmreeU2j2lIyoDZzID1cVFsayY/bYi6HkIDl9VJRQRhaL5ddElhyDjIAPVYwUkDEVj7uqqdmYVIKIXlZaMMELzAAAQAElEQVSXrVuVnjToCh1NK+VPTq1mF8CKJs/kIdDC6VDtCi2rFZDQdA1j3JcMKi9/5blwaM3KGFeXLi5HZq16mV/Pzj06oG9E33fmNk4sWb6SlyxfCbLXBa7atcCVlQlKbKxIXPCKIERO5GHk0FHQCogZ+G+E8gF7D2Dhy69A6SczoeY770Ns135ghETBCTjsVSCKQIreR9avajyxqwmKtr1MpMIaWwFKLJKq7KoCrSTLCJA/KA7nYSJbiobjwCJaREQYZ7MwJL9k7pyaiYOuEGBQlBdmiGUKZLFLhEoYmZj0tgkQ77Micc5lFuNL8I28+WT55BfjXV26IA/qHkfDxudlzluQmzd4cDDyC87b7yVmIIyBbbuBHj8jB52W6HmFcGjoICln1nfc1aoTRAzTqlmguK4a2QQR1DgAT5Jw/CzrKVLRti0lyrtOSoCg1qiCpG3KnWVGRahpOY4iPR0sLQNDO8sKULZwsRHJL1LVpGQEim+Jtm2dHG0JJjEn6S8FhhrdB8t5svtECLqLjokx199wqOCzDwPB75fE+Lr3BAzqXkeDJk0zlyzbV3DDyOKKub96y9hzQnhFGE88NpZlfbGUunwg7ZhDEmUsAxMz35dmhXEg9hcRdQI2GYQBJ5iZ9LPCRlvtqLOytYC9ipLtB4PqsgHMsqOnxav4TQoQ1I7knShd+E3tlGuuN1CzKlzIWSGoi2rG5OQUcU94cVEldUzcB3slQFoFXO6UuHvHHT057u+N3PN/UBTVzTBiOpXU9CaZX84+XvLKCweKxj9u8tBZ3yn8dAWDK39k4W0bQWnbXtQJWu3vBKDjSpXBm/oz6pp4kx0VUoIyYCmLSQUyBplQMe2FBy2sgEUXs4+32Ddawe4df0h18OHiD2fUSbz6OuHb2bAJaS09nFI61eWAwY/nCW6gTXq0JkI086bxOE//AaX+99+hwa6d+vB4gIjJxIPJOUljH0z2Xdh7f+FjjxT4v/mTrAYmgLZ/L/B27a09Ayh4lMGTKYGbag2slhh2SBhNolgDauj2wDMGJu06FmGg2BRysWjaaQrhSlhMaEap48iRDRv+EAXI8y/+rrRi9erE2PYdOeqmTOdoKQJ4WIN6dIxhHjwoMoX2Rds7BVerBTcwJ3nSlNz8If0LS3v2rRHfsSP1D6JSH25GzDhn67ats2fNP1m+aM6hsldfL/Av+NbiIp3LgtYVUm9IjwNiaqqgUlhHQRqZe7tljiDOVLa2YWBQV2Ga9YQok1kgO++2kUDCKaJgIn0FKQKXJbPsREH42Lo/RgFoIHYXvf5KV1/HjmTLVNriR7QEA3DL9RvRMRFz717GwjoDRvCY2Pgh6jRaIbFhynJqWnbCg48fLLr7Vpc8d3FCTFwSA83aV0PE6oylxvQdmBbXc6A/sOGnvIrPP8n3f7vQH9m9x0SbZ3+uCFMZqrUbUuW5K0WBmJpOq3em6Odoj56deo4WVFAAZ2gIkZO2lxcVUgZBcrH2GKKpTzNfKICApiQIHFrxg1FxovAP6xZ+4OSnnzVJvHtsord1a1UKmwLy5gAeuV5DWfI6Ikbufs7zCxxyzcyqdl+2X2Rzy6jEPDHmooEBbeWKfUU3j6zLPpmV4JOoVQIX9k6AsBGTAuAkd/tOaTHtO0HqY8GAsW9PaXD9+rLw9i1+ff8BTS8sNDEQRKRtWiTGQeea6S8PmUXFmllxdnblVlu2kX3NmsVmqtyRpBDhhAmHrRquG+XRWoW0Vso3UoxA/bSivAoRXVFrGctfYAIHqA4t2yCRf9cskXL/wxSAo2ZuL5z4zIXeDz9zyhStUj9Ag3ukrGyPfF4jv75+s24c3u9x1Mq0Qlo7lSl+jRaTkjesmdkJ458MhC/tf+jk/fea5vMTE30R5lNt6yFmCjlA1EfIQIWprgRn45apzmYtxUXIHCTDNCQlYjBgpiw8Th0kbobDZnFRcXDr5oPlSxbuKvtqjl87vdTprxFvg/sf8NVNUWXZMA1dt+y1ndiJEj0qf9rYvx5AiBRadaMWS4XgaMobWz2Wo1FAdcdRkVVZP7lvv3/PnLnwR+8Ysq905udN/DctS1R79CgB3UTkXEGnI17t2IkUIKJt3qi4u3Wz+zhVOsaVxFt7QyDGVLVhyjvTNh0/v3NheZ0ck996R9gTMlPcRCOpTKQIVaAkNHLiVekCxJXElCAAnvZmkdVoDwmVed0eR2xSmqt+w+aJg4f2MB48tv7EW1N+zH/ppQj3/64bNMe1mPqar+6QIQAhk5mEhgiOhyU2U6oSb7AH1dQQgsetGkEmU4RM2XULNaPEg4j5RT7Avld2YxVZkaBkw0fTzXBZxTmxadSavHH3D8j5bpkqyU7aJoK0NkHt3v0IvP5GWWTZ4ky4fYzYDNYOga3C0aqOLRZpXzfccnrNZqkzP9+Yd8lFspychOyKvwXDETPJi5DgjG7WbW0gInZliWJLNF/sWFsSBSnR9L3JOJpomDoxQyBWSc3sl/n4k03jhgz5+ujNow5X/HZ+veLOqRnffPIUV43+F4MeMWnULXzfhr+iOQAB4kW7VJCjxyBwHIGHiGstDrTaidt+siKhiKiqN9QWnyjLshkoLDy54c3fTKb53RTgRPDHNbtKJ7+a4bzr78XUy59xSHR26qpKCb7yyPLlBs/LU5XkGoAEWVpz3t4eusoZsghQZoK3bftmaW++szFv+BWEFficAwed8IdMf5hBvAsh2UWzgx6yLIuF0kSJ6q1EXR0phSRWXRlUSWaKtW2P3Z5XgHMGQC1f81Y31V/03fv7L780t+z0my17M6++Mr7hsxNld0Ym6iGTYjVr2Cv7QlrAV9R+CyDHcm4CJzjo5XSiVfWU0fZ2lCJ2qkQCPbVORRynKnBy8xuv6f6jJ86pjSPX5o9/vH/NXhc5paZNTYzoHpaVlezo0zMv/MmsitBPy5NjBg9F0QeuKgoQzqD9h11GBoghMzNm4KXhyOtTtxcPG5oVM/PjOO8lQ8KGxo9VmFgUZMyn+vPd8r7dXslkHjk53askpDjA6yJM3wTN1DEU1vBkcYWed7g8cuBQhX7smMZLSxRJdcZJGRlp7iaNs2LatLu27lezp+7pccGRijX/0UrgSujSPr7eQ4+4ki+6WDQnFINvsXcrHbxqJp/EXqqAsiQVRRy0MkGsqzygUgE4pXutfFJllzNxa0jpHXKkeOu2onXPntqo+1xQAM0sD64vuuu2dr5534Z1ido5QYZjyFBSgILAp5+k+QYPrewpU+kH2eCQ+NvyjsQ1mxqvE3/N9SHdX7avfMjlWdK0GQmu4VdTtyjyMk4aMSkmq8U0ff2PmvH5x4axbh1iSZnAD5BznQfCYbOk5F95/3GOrIz2KaNu6J35+GMz9w4bFjZL/2WPPsYU5o7v3jUm6+bRvqRLBqHT4QSduldZPbDtiMW6OJvuVRnukoimIwiBfA46NZIi0CQKBIgkmoWUUgTgdlsRAW2nUhka2gFEwZpHHuSa1an1nNs8+mhgyQ8J0lNP1FMff0rnEUxTe/d3y9kZReF583Xj8FGXI6MmgkkYlr3Xol1cavEKK38nZ0himlknfvSd3JDYgbKrrzHNE/nJ3nvv5YxotNyUpfhUp/OiIeDqN0QzDu3z60u/q4jMnR3UV/5kmCeK/925lmlHji869sgTya4GdXyO9ORw6P8rAGOq5PQ0aeRNGjDQlzBksBrfpA0oqsRMg3MjZDJOfV+qRyk2iGOTZaNcCdJyrQKhvJADGrLgolYyA6ptNShK7KgLi9dqICUKRW0lkWSnfHL322/6D846LfrX2dk+HgC2+ic87Y1p2iJdumIoY86ETOeVV+4NPv9SUfDrz3LUMXdzZjUMFTdM1ECLQrMqqNjGvel3nxoxMz23jKGCtH3+m+/UzP27030vTmKipCtsks9AregdaladZOfIuikxI28yeHFhxNy5PRBZ/VNY27RRN/Yf1M28EwYvKeUCJzg1dVoU3rOf5pssx/lkOSFedWTXdHiaNHF727Zz+lq1VT0NmzCHRyS3OA9xRm1vyWQRYE323E7rVZZvRb12m0dkmgwCJ00Il1guq1jjqpV8WYCYNchkHhweBIfT7n5ice6QyU41VLJt+4l1Y8f+nmN1RhSAZF1gxHVdoUZGstKta45rxI37Qy+/fLD81Vdq+a4doSi+OGA6FzGyXXpXhX9FnUJrhXBJCC4lwjPYqDFOKSFpR9nQq8P61m3ZsdNnOhy1c1AUloitxQwU3aMYk6TYZLfcuYfb2bWHtSRTa5GA38TyUhOK/WiGyk0Ia8gMGkLyuBySnBgvO2NjJSU+QZJi4tAhi6CCtgblxHQh756cyWjRkW3rhdLaKbvKDYIpAyx6YTMIV3AIniRCp+XBi3BWJPStNjqkDlZ5rb2XBAeISbAq0cQuAxIRQp0K18vKjv044hoz8q/N1DmjAAYPhNcErx7W1bt4UYKzUeOazuHDDoenzcyr+HhG3YRb7jCYVll2Z4FCtjmg7hKiTi9qEwHinIgFFWGzhuOK4WrsHO/2isuH7i5t2zLb9/a78e5Bg6lzIKKpW8QTwa8mmo1NqLEaVDNwx6lSTIJDyRAdGUTCgtn+ukK8MAlQ0e0GTgYHQ3SmFPQ+sc+DONbeBCvK1IymacX6by/VsoXiaUEklQMtTMfQkm9V0oiiD8EfpMxJtLDSei99t8OJ4IuzKtcETY0TCMjw+Joxt4YK1m38vcfpjCkASdA8fPSn4KUXny8vWtTI9dAjpAC5ZRMn5sReda0suQXrLUqfFcGTGJOoUyj2Chc33aOInYfB5BEzxXnxZe3lteu3+K+49ED54CHJ2qgb0mMef0pVaqQRKiloXaLEJlp5E0WfaCk1TIsLSANOx9FiTCGZRfJkRBYUYZxd8VTV/8wS0cjJMk8CrhOt0Kp56SZAOIQQrkAww7KgF1q7xdDpUKRP2kE5P1FPXVn6GyXX0oDHpdOmSpy6y9KuupLEPFL+5gfuK9n/frTX4p9HAUj8xs59P5T37ts9ZvHi+u67b88NvfTaofK3JzdKvu9BAzQrFBREtyq4vHJlsOsn6AmfyqA0QuYwYsYozZp1iF2xclvg+hH54anvlOsLvs3wTJiQ4LlqOJM8DqvNll1uYsfflYWCYmCjwqznon2GbNq+Ve5uv0bnRmQX8thtg02rghW0WsRhI4ygRbhF2aZ1m7AJu8WH+DbJJRvmiZN6eOsKh7NLL2CMLJvopUcirArxBXwIXpr9oppAkiRZlU7seHJC4Y4zt1H2GVcAknJzZ+73/vMvaBXzwovHI19+taX08QnZMQMGxzoaNTQxaBKyRxJtOSmcIhqMShOBEO+UoEKjLUbo2LDpkpJrtIv9cnZuYPzDu4P/eP6g//qRxeFp79bwjRsX5+rZlw4zWIQTLB1lJEdL2U/B1VkVGmmVaZwKvUatitWzxc7DUA2IhqBrHEwdBRGYHBpBiKX8j/Bt6WiqEqE9s+fPQ+nBEAAADQ9JREFUCZW/PcWTcP+jEnN5EIKWExrdNIJAKgYQn2pFEQwVGRQV8nc+NSF/yyPjz+TYnBUFIPGbe/ev999xR4KzVfOjodnz1xc9cHfv9Flzie5IQ1G9IYdwCqsVdNLv1E7Kq1BimZBQhhJq5JQpTTzPPBevtG2zueK20X592Qp/ybJ+8Y6L+qS4bx3tc1/QR1K8boo0qMFSJRgf3XsC7UEVS3l0hO0m5vbYkD0nzxx1Lqq6jDD5N6Z4TojtyImqAbEkKDKTqImKyfXQimWB0pdf1ELLFsenfTbL4SDeRJiSVXb2w64tkRDi0wFcLjI9tFsUGMe3/P3vBbue/1VdR/4UCkASMI8cCYaPHyEf+XDF7Pn7yt5967z4kaMMFjaY2PmJtJ/muGX7o5AqCVnoODVUHg67vWLvQWHZDcGpzXENuTJFbdVqfcWtN+dFFi4r1eYtpIcn0LJpgnP41XHOS69wOGvXkUCx7L1V9MEthoWVbaHsAZUBitIA2s6IlIbavou2HfQOLp6jtpikrVFmEzIOEjpkTrs9y0xGfqIgFPzkm0DZzPfD4UXfS5JDTkr7Zq7i6tUbedgQS4P4PDtLaFLBJ4KXegWDSzZ4SfnRjbeOKDnySdVurP8tCkBis3nEqK4suvueVGeLNimeNm1MEPsKUUWGmBZRRF2EV/Yc86iBchPz9sm8QRuUTJMIKKI0BYJGnJLT4MLYOQt2hV98fnPFhCcNDEWCxqZtQWPTAyeCTz7pVTp1iVH79fPIHTo5lIaNZMUXSyU4oiEI0wBMctp0uypbxKAWHiES9FZ8IWqz0AESoThIHSJIQYKmbuzbEw6vWxeMLJwfCS5eYhhH88TNVetmJ6XM/IRmvgHlOuMOSXQ6pwjAIoWCN46BL0WWJMnJQhXbth5cP+L64MnTZ/ic8wpQXTReHlhaeMN1g9KXLXcoMQnINFN0bRfAioiQbUeK0jumGacmZqCydA7wGvUAfbHIGae4nF5FiJgqczhaeh8Yl63267+u4uEHjmjzFtP3mFhWQY4iPWgVcEi1a7vlFi1djtZtnVK9Rg61do7MaiQDc8RI4HZJzOHgVAWGdjROiz83Tc78QW4Wlmr8yFEjsntPxNy+MaKtXR/Rt27lvPyU/sFuV5/z45Peel9RsrORB3Qr3LfMixXecfAlAcTWcMi0KhUdeuetYzvG3mdoJdTiGv4SCkBSGN68fUn+iGsuSv/oc1VRXVRQYkVtUlWBpOXGgSKpSqYnvfaukq9mZjtG3ko2mUrzVNlaCSQR/4cx1dGyzUUJcxbsj8x8f13FE0+UGFVNKDgYEOa5B+gB+udf0XMMFElmcbEyi42VWIxPYl4vMArbqKZF54i6xnk4ZEJpOeflZSb+cncuWU6MjYsb92iM69ZbUQYP8oBGrF6JtlWxS8BpcYmpocreGiqES3ZsPZI7dmz5iXmV+zD+pRSAZF/w67nLikbf0i/1nXcpiOegm6Ifjl0RGf1d5AY8XXttLvvgunKtfbd4tWlTzkKmToihw6qRsKLusK5ITGrmvXpEffeAS7YEJr28ruKVSWH+z2cXgsENLC6lx+legyS5HT7PsGFxngcekl11GyBt6owRnaE4K2H3KQ2teFQ5voYLmPfI0eO733i9YO+rk0zz9yWm/OkUgGRr2XvTFXCo/VNefwOZKjNqnyQwVovnYZWhAlfB6Wgdd8XVC/PG3tGVfT1fUSQnbRqn6ZQsQea0ChCtfZhZ0PBIsYnd4sY/0dxz3YhNgTcnbw6+817ALPwVZV+/ThxKw7qxzuHDfO7BV8muek3AUIHzCoP6xnBOLWfIikhMUVTJnaQAS9h7qPjEB1MLD78xVY/kn5G9C/+UCkCysezNt2nLz4tT33jTyZwuAwJULG2zfmzkHTWjgbf/gLWeN1/dELr79k7eyW+bVCclqgmotJqJwlzBrxPorclNFoEER3adPo5nXmgfM3rMlsD0qZsC704/aRw4pQbRJWUnKywr20B/2ID8fI6lZRw1sWENmQNJcrtllpzkVBo2dCnt2nkc5/dUHc3bS5Dko0Y/nGw9MZsE943wSIfEiKDmDevoWrm8pOyTD4pzP/5Cj5wU+xkrkks1OFWS/r6tEf60CkCyqXza+wHj+NEr0qbNiFHSMzQe0kXHeYscSyEiSsyAAUkvTHr1cNvm28N16zV33PuAIVGIhUzTrZAtRmXgJN9AbMtC4ToR1TgkOtKz+zjGPdkl/ta7dwZmfbGhYtq0g5GVP1FfqTA/XOSQmDNWuai/W+nXj5QBZHCCDChzjxOdDq9spMQz1RkjUQ236D4XoJYowldRwKtSwGoaDjCZv8JU1m/RjaUL/fmzvw74122OdsJRmFNtEd+r55HQzm0F4f1nrhD2z6gAJLnBhd+9daxH90Fpb0yt77ngQpMZFhGabKlwpMN6hqN+g4tTnnv+s/xbxnggKbmB8/obDQiLDoGmQbuwMfACQpxdpR3NOkpMN000wav4kjrFjRzVPubakcf1DWu3BL76dEdg9jcntB17i7Qpb4M25W2X1KalV+nWTUQLrF4DyUx0AgTD3AxQ0tYByExkIY2bWoXBTpaYkQP7w/qe7Zq5eatubtkcMXftEfth2uKQ3I4uSVcMaRM7YOCiwrfe+qMH/5xVAJJCbc++t4/27tU3cfxjPRLG3u9S3E4DaacoKpOhtI5mdI69+bbc4JIlK/wjbgKm8UbqqFGckTNgcuqnFwpTlziEGDeAl4iaNgOdHAwilJgQ5kwGVktt26mep32nAckPTzgW3rR+d3DJot3BRYuOaZs2F2vrN4negEIofo+LkyWfTwInbfloIIRDJvorOFZUVO32UCUqc8q13E2bdIi/bHDPhOuuDbCTZS/sv3r4oeC2s7Ir2J9WAUiIzTu/+NHxO4Pzvrkk+R8vNPSc3x05SDo1nBLQocmuSnntrfzItu0rwjffrPOSgpaOseOoZkq0USD/ywQoDdKGYwixpAi2fxBt/iGJovywTvigQ5I9DbxdezT2du1h4IOPl2h5R/LN3dtPhLdsORbetrXA3H+gVD9yLGiWlOoYOWHSpplE0QZFckput1Py+bxKbGySWjM9U23YoH5M2w4NXe3aZbsatfA6FGlewQfvTz42enTQ8P/LPYfOppzTChCVg6FVa187euH5HeOuu75P7Ni/p6vnNaLR1TFkxKrJKTekffLpy8cvvGC19sAjpbh1R1fpldc8kJRoQNC0QkkmWDmkCJoKEOMA8DjITxcmxd7Aj6J1kyOGRYsgch/SHDVrZ8jZtRVfn4uFaZFN0IwKf5CXlWtcC5gQiiAzuYM5VZequj0Y63MqqtsjxXhVU6FaOXBygGPGseOTDj54/6LCGR/AOSZ/CgUgob7OK0vfm7ah/LNP2sZdMayH57bba7lbtaJAsbajWavR6V/MeS3vkot36x9+VMQ3b+rhePnVmlLPniI/w0LUl1fg94bBoMRAqIggeFUUffdcMrGIrC5corSNvlDk40WRCxg2a4fAHDfzxHhUdwzlBEi5iDck0EjZAGaQw6FRixwBF5ebxYFZxR+982n+P54u0o7lwzkofxoFiEqYV4RWlLz37qrSD6Y39fTp3T5m2PDGjt69W8R07zaWfb/stRODLynWt+38MtS7V3Nz1I3t1QcejnPm5Ii+0aLs3GIf0YpQrjMgbq1LBnDTquCkola7H5i9wyyJVZhJHAACmmi/H5vHaDcatphBnCnMIQF3sRK9PLCy5ONPvymZ+OLB0Fba4vqclT+dAkTFQN3cFJi7gB4J/9fe+by0EURxfGZndo1JMBKthNpb/YE9GBDxYtFboace6qFH0UP/CPFeeu0hFLzWgz8qokfxIkqphahoC20TWwgRDBrNdpPMTnaevK2ChEIFL8bZD7zLwt6+89h9+/b7ZQ87usPDowOhly/G46nUx7Op6UPxZWfXfT/zQy4s9nuTr5PW5ESc93TjvXimgaBBhd/4QUrwOwOKwWJALY5Wf0AsRjFJgJi4c3Y5lr5KuPXt/XFhBzitKUZcKkm+un+wfb68uOl8mD2S33zrmbtOwwrgOkUvf/zZnp/HihjxWJTFWw2cxJEalOGk+Kn69k1apN495s+f9Vljrx7xpyNR3p5oQkM+f8kDuwMuIOIzABo14DlXpPo3HoMawCi2evw6wXEwhRtnipCKKpUL3sH3TGVjfd9dXfkpNrck/CdZ9I5xLwRwHUednmPVXxdgO1/l3BJWhD5oS/BkspMNDXaYvU/aWE9XlCUSzRCJcWo2UeAc/9by3QuU3x+Eq+ySrQrHZ+L3r1OSzebk3k7OTe8WvEzWq1szbyTunQBuggOFk4xcW8fCsGqcL4ZoLNpstLSYJBxmxLQMzEQGBTUihEvKZQF2qapsR/3jXb+R0VIA9QBRpALFPxWveOsQpkYjEIDmBALQnEAAmhMIQHMCAWhOIADNCQSgOYEANOcCf5/ABe52W2AAAAAASUVORK5CYII="
              class="app-logo"
              alt=""
              aria-hidden="true"
            />
          </div>
          <h1 id="about-title" class="title">
            ${escapeHtml(input.applicationName)}<br />
            ${escapeHtml(input.versionLabel)} ${escapeHtml(input.appVersion)}
          </h1>
          <div class="meta">
            ${input.optimizationLine ? `<div>${escapeHtml(input.optimizationLine)}</div>` : ""}
            <div>${escapeHtml(input.copyright)}</div>
          </div>
        </div>
        <div class="spacer"></div>
        <button class="ok-button" type="button" autofocus>${escapeHtml(input.okButtonLabel)}</button>
      </section>
    </main>
    <script>
      const closeWindow = () => window.close();
      document.querySelector(".ok-button")?.addEventListener("click", closeWindow);
      window.addEventListener("keydown", (event) => {
        if (event.key === "Escape" || event.key === "Enter") {
          closeWindow();
        }
      });
    </script>
  </body>
</html>`;
}
