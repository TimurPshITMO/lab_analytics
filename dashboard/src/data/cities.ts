// Данные: 46 городов мира (1991 г., Union Bank of Switzerland).
// Источник: задача_2_Economics of Cities/Econom_Cities_data.csv.
// Каир и Джакарта исключены (известен только Price), как в ЛР 1-3.
// Work — рабочие часы в год; Price — индекс цен (Цюрих = 100); Salary — индекс часовой зарплаты.

export interface CityRecord {
  name: string
  work: number
  price: number
  salary: number
}

export const CITIES: CityRecord[] = [
  { name: 'Amsterdam', work: 1714.0, price: 65.6, salary: 49.0 },
  { name: 'Athens', work: 1792.0, price: 53.8, salary: 30.4 },
  { name: 'Bogota', work: 2152.0, price: 37.9, salary: 11.5 },
  { name: 'Bombay', work: 2052.0, price: 30.3, salary: 5.3 },
  { name: 'Brussels', work: 1708.0, price: 73.8, salary: 50.5 },
  { name: 'Buenos_Aires', work: 1971.0, price: 56.1, salary: 12.5 },
  { name: 'Caracas', work: 2041.0, price: 61.0, salary: 10.9 },
  { name: 'Chicago', work: 1924.0, price: 73.9, salary: 61.9 },
  { name: 'Copenhagen', work: 1717.0, price: 91.3, salary: 62.9 },
  { name: 'Dublin', work: 1759.0, price: 76.0, salary: 41.4 },
  { name: 'Dusseldorf', work: 1693.0, price: 78.5, salary: 60.2 },
  { name: 'Frankfurt', work: 1650.0, price: 74.5, salary: 60.4 },
  { name: 'Geneva', work: 1880.0, price: 95.9, salary: 90.3 },
  { name: 'Helsinki', work: 1667.0, price: 113.6, salary: 66.6 },
  { name: 'Hong_Kong', work: 2375.0, price: 63.8, salary: 27.8 },
  { name: 'Houston', work: 1978.0, price: 71.9, salary: 46.3 },
  { name: 'Johannesburg', work: 1945.0, price: 51.1, salary: 24.0 },
  { name: 'Kuala_Lumpur', work: 2167.0, price: 43.5, salary: 9.9 },
  { name: 'Lagos', work: 1786.0, price: 45.2, salary: 2.7 },
  { name: 'Lisbon', work: 1742.0, price: 56.2, salary: 18.8 },
  { name: 'London', work: 1737.0, price: 84.2, salary: 46.2 },
  { name: 'Los_Angeles', work: 2068.0, price: 79.8, salary: 65.2 },
  { name: 'Luxembourg', work: 1768.0, price: 71.1, salary: 71.1 },
  { name: 'Madrid', work: 1710.0, price: 93.8, salary: 50.0 },
  { name: 'Manila', work: 2268.0, price: 40.0, salary: 4.0 },
  { name: 'Mexico_City', work: 1944.0, price: 49.8, salary: 5.7 },
  { name: 'Milan', work: 1773.0, price: 82.0, salary: 53.3 },
  { name: 'Montreal', work: 1827.0, price: 72.7, salary: 56.3 },
  { name: 'Nairobi', work: 1958.0, price: 45.0, salary: 5.8 },
  { name: 'New_York', work: 1942.0, price: 83.3, salary: 65.8 },
  { name: 'Nicosia', work: 1825.0, price: 47.9, salary: 28.3 },
  { name: 'Oslo', work: 1583.0, price: 115.5, salary: 63.7 },
  { name: 'Panama', work: 2078.0, price: 49.2, salary: 13.8 },
  { name: 'Paris', work: 1744.0, price: 81.6, salary: 45.9 },
  { name: 'Rio_de_Janeiro', work: 1749.0, price: 46.3, salary: 10.5 },
  { name: 'San_Paulo', work: 1856.0, price: 48.9, salary: 11.1 },
  { name: 'Seoul', work: 1842.0, price: 58.3, salary: 32.7 },
  { name: 'Singpore', work: 2042.0, price: 64.4, salary: 16.1 },
  { name: 'Stockholm', work: 1805.0, price: 111.3, salary: 39.2 },
  { name: 'Sydney', work: 1668.0, price: 70.8, salary: 52.1 },
  { name: 'Taipei', work: 2145.0, price: 84.3, salary: 34.5 },
  { name: 'Tel_Aviv', work: 2015.0, price: 67.3, salary: 27.0 },
  { name: 'Tokyo', work: 1880.0, price: 115.0, salary: 68.0 },
  { name: 'Toronto', work: 1888.0, price: 70.2, salary: 58.2 },
  { name: 'Vienna', work: 1780.0, price: 78.0, salary: 51.3 },
  { name: 'Zurich', work: 1868.0, price: 100.0, salary: 100.0 },
]
