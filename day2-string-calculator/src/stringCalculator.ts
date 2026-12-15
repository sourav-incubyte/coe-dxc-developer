export function add(numbers: string): number {
  var result=numbers.replace('\n',',').split(',')
  if(result.length==1){
    return Number(numbers)
  }
  var sum=0
  for(var i=0;i<result.length;i++){
    sum+=Number(result[i])
  }
  return sum
}