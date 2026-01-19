// Traditional Chinese Financial Characters
const CN_NUMS = ["零", "壹", "貳", "參", "肆", "伍", "陸", "柒", "捌", "玖"];
const CN_UNITS = ["", "拾", "佰", "仟"];
const CN_BIG_UNITS = ["", "萬", "億", "兆"];

export const numberToChineseFinancial = (n: number): string => {
  if (isNaN(n) || n < 0) return "";
  if (n === 0) return "零元整";

  let str = n.toFixed(2).toString();
  let [integerPart, decimalPart] = str.split(".");

  let result = "";

  // Process Integer Part
  let zeroCount = 0;
  let strInt = integerPart;
  let len = strInt.length;
  
  // Split into groups of 4 (wan)
  let groups = [];
  while (len > 0) {
    groups.push(strInt.slice(Math.max(0, len - 4), len));
    len -= 4;
  }

  for (let i = groups.length - 1; i >= 0; i--) {
    let group = groups[i];
    let groupStr = "";
    let zeroFlag = false; // To handle consecutive zeros

    for (let j = 0; j < group.length; j++) {
      let digit = parseInt(group[j]);
      let unitIdx = group.length - 1 - j;

      if (digit !== 0) {
        if (zeroFlag) {
          groupStr += CN_NUMS[0]; // Add zero before non-zero
          zeroFlag = false;
        }
        groupStr += CN_NUMS[digit] + CN_UNITS[unitIdx];
      } else {
        // digit is 0
        if (unitIdx !== 0 || group.length === 1) { // Don't flag zero if it's the last digit unless it's the only digit
             zeroFlag = true;
        }
      }
    }
    
    // If the group is not "0000" or it is the only group
    if (groupStr !== "" || groups.length === 1) {
        result += groupStr + CN_BIG_UNITS[i];
    } else if (result !== "" && result[result.length-1] !== CN_NUMS[0] && i !== 0) {
        // Handle case where a middle group is 0000 (e.g. 100001234)
        result += CN_NUMS[0];
    }
  }

  // Cleanup trailing zeros in integer part logic usually handled above, but ensure "Zero" isn't leading unless value is < 1
  if (result === "") result = CN_NUMS[0];
  if (parseInt(integerPart) > 0) {
      result += "元";
  }

  // Process Decimal Part (Cents)
  let cents = "";
  let jiao = parseInt(decimalPart[0]);
  let fen = parseInt(decimalPart[1]);

  if (jiao === 0 && fen === 0) {
    cents = "整";
  } else {
      // If integer part is 0, we don't need "Zero" at start.
      // Logic: 0.50 -> 伍角
    if (jiao !== 0) cents += CN_NUMS[jiao] + "角";
    if (fen !== 0) {
        if(jiao === 0 && parseInt(integerPart) > 0) cents += CN_NUMS[0]; // 1.05 -> ...元零伍分
        cents += CN_NUMS[fen] + "分";
    }
  }
  
  // Fix: if 0.50 -> 零元伍角 (Standard HK practice usually writes just 伍角 or 零元伍角, let's stick to 零元 for clarity if int is 0)
  if (parseInt(integerPart) === 0 && (jiao > 0 || fen > 0)) {
      result = ""; // Clear the "Zero Yuan"
  }

  return result + cents;
};

// English Conversion
const EN_ONES = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];
const EN_TEENS = ["Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const EN_TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
const EN_THOUSANDS = ["", "Thousand", "Million", "Billion"];

const convertGroup = (n: number): string => {
    let str = "";
    if (n >= 100) {
        str += EN_ONES[Math.floor(n / 100)] + " Hundred ";
        n %= 100;
    }
    if (n >= 20) {
        str += EN_TENS[Math.floor(n / 10)] + " ";
        n %= 10;
    }
    if (n >= 10) {
        str += EN_TEENS[n - 10] + " ";
        n = 0;
    }
    if (n > 0) {
        str += EN_ONES[n] + " ";
    }
    return str.trim();
};

export const numberToEnglish = (n: number): string => {
    if (isNaN(n) || n < 0) return "";
    if (n === 0) return "Zero Dollars Only";

    let str = n.toFixed(2).toString();
    let [integerPart, decimalPart] = str.split(".");
    
    let intVal = parseInt(integerPart);
    let result = "";

    if (intVal === 0) {
        result = ""; // Don't say "Zero Dollars" if there are cents, handled below
    } else {
        let tempInt = intVal;
        let groupIdx = 0;
        let parts = [];
        
        while (tempInt > 0) {
            let rem = tempInt % 1000;
            if (rem > 0) {
                let s = convertGroup(rem);
                if (groupIdx > 0) s += " " + EN_THOUSANDS[groupIdx];
                parts.unshift(s);
            }
            tempInt = Math.floor(tempInt / 1000);
            groupIdx++;
        }
        result = parts.join(" ") + " Dollars";
    }

    // Cents
    let centVal = parseInt(decimalPart);
    if (centVal > 0) {
        if (result !== "") result += " and ";
        result += convertGroup(centVal) + " Cents";
    }

    return result + " Only";
};