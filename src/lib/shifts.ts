import type { Shift } from '../types';

export const DEFAULT_SHIFTS: Omit<Shift, 'id'>[] = [
  {
    name: 'Jornada Completa',
    color: '#3b82f6',
    isDefault: true,
    events: [
      { time: '08:00', type: 'entry', label: 'Entrada' },
      { time: '10:30', type: 'break_start', label: 'Inicio Break' },
      { time: '10:45', type: 'break_end', label: 'Fin Break' },
      { time: '13:00', type: 'lunch_start', label: 'Inicio Almuerzo' },
      { time: '14:00', type: 'lunch_end', label: 'Fin Almuerzo' },
      { time: '15:30', type: 'break_start', label: 'Inicio Break' },
      { time: '15:45', type: 'break_end', label: 'Fin Break' },
      { time: '17:00', type: 'exit', label: 'Salida' },
    ],
  },
  {
    name: 'Turno Manana',
    color: '#f59e0b',
    isDefault: true,
    events: [
      { time: '06:00', type: 'entry', label: 'Entrada' },
      { time: '09:00', type: 'break_start', label: 'Inicio Break' },
      { time: '09:15', type: 'break_end', label: 'Fin Break' },
      { time: '11:00', type: 'lunch_start', label: 'Inicio Almuerzo' },
      { time: '11:45', type: 'lunch_end', label: 'Fin Almuerzo' },
      { time: '14:00', type: 'exit', label: 'Salida' },
    ],
  },
  {
    name: 'Turno Tarde',
    color: '#8b5cf6',
    isDefault: true,
    events: [
      { time: '14:00', type: 'entry', label: 'Entrada' },
      { time: '16:30', type: 'break_start', label: 'Inicio Break' },
      { time: '16:45', type: 'break_end', label: 'Fin Break' },
      { time: '19:00', type: 'lunch_start', label: 'Inicio Cena' },
      { time: '19:45', type: 'lunch_end', label: 'Fin Cena' },
      { time: '22:00', type: 'exit', label: 'Salida' },
    ],
  },
  {
    name: 'Turno Noche',
    color: '#6366f1',
    isDefault: true,
    events: [
      { time: '22:00', type: 'entry', label: 'Entrada' },
      { time: '01:00', type: 'break_start', label: 'Inicio Break' },
      { time: '01:15', type: 'break_end', label: 'Fin Break' },
      { time: '03:00', type: 'lunch_start', label: 'Inicio Refrigerio' },
      { time: '03:30', type: 'lunch_end', label: 'Fin Refrigerio' },
      { time: '06:00', type: 'exit', label: 'Salida' },
    ],
  },
  {
    name: 'Turno Partido',
    color: '#10b981',
    isDefault: true,
    events: [
      { time: '08:00', type: 'entry', label: 'Entrada Manana' },
      { time: '12:00', type: 'partial_exit', label: 'Salida Manana' },
      { time: '16:00', type: 'reentry', label: 'Entrada Tarde' },
      { time: '20:00', type: 'exit', label: 'Salida Tarde' },
    ],
  },
  {
    name: 'Turno Corrido',
    color: '#ec4899',
    isDefault: true,
    events: [
      { time: '08:00', type: 'entry', label: 'Entrada' },
      { time: '13:00', type: 'lunch_start', label: 'Inicio Almuerzo' },
      { time: '14:00', type: 'lunch_end', label: 'Fin Almuerzo' },
      { time: '17:00', type: 'exit', label: 'Salida' },
    ],
  },
];
