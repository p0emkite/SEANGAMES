export function canRedeem(inventory,claimed,number){return inventory.has(number)&&!claimed.has(number)}
export function redeem(inventory,claimed,number){if(!canRedeem(inventory,claimed,number))return false;inventory.delete(number);claimed.add(number);return true}
