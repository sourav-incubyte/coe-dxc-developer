export function add(numbers: string): number {
    var delimiter=','

  if (numbers.startsWith('//')) {
  const split = numbers.split('\n');
  delimiter = split[0].substring(2);   
  numbers = split[split.length - 1];   
}
  var result=numbers.replace('\n',delimiter).split(delimiter).map(Number)
  var negatives=result.filter(n=>n<0)
  if(negatives.length>0){
    throw new Error(`negatives not allowed: ${negatives.join(',')}`)
  }
  var sum=0
  for(var i=0;i<result.length;i++){
    var x=result[i]
    if(x<=1000){
        sum+=x
    }
  }
  return sum
}