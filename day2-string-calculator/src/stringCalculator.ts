export function add(numbers: string): number {
  var result=numbers.split(',')
  if(result.length==1){
    return Number(numbers)
  }
  return Number(result[0])+Number(result[1])
}