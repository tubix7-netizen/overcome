// Old menus and combat helpers can still call these hooks while reading a
// legacy record. No school can be selected and fights load no school scripts.
export const secretChoices=()=>[];
export const currentSecret=()=>undefined;
export const secretElements=()=>new Set();
export const selectSecret=()=>false;
export const missingElements=()=>[];
const idle=()=>{};
export const createSecretEngine=()=>({step:idle,onDash:idle,onCast:idle,onStrike:idle,onHit:idle});
