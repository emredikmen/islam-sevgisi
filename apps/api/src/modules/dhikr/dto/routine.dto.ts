import { Transform } from 'class-transformer';import { Matches } from 'class-validator';
export class RoutineCodeParamDto{@Transform(({value}:{value:unknown})=>typeof value==='string'?value.trim():value)@Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/u)code!:string;}
