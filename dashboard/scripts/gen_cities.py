import csv, io, os

base = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
csv_path = os.path.join(base, "задача_2_Economics of Cities", "Econom_Cities_data.csv")

rows = []
with open(csv_path, encoding="utf-8") as f:
    reader = csv.reader(f, delimiter=";")
    header = next(reader)
    assert header == ["City", "Work", "Price", "Salary"], header
    for city, work, price, salary in reader:
        w, p, s = float(work.replace(",", ".")), float(price.replace(",", ".")), float(salary.replace(",", "."))
        if w == -9999 or s == -9999:  # Каир, Джакарта — исключены в ЛР 1-3
            continue
        rows.append((city, w, p, s))

assert len(rows) == 46, len(rows)

lines = []
lines.append("// Данные: 46 городов мира (1991 г., Union Bank of Switzerland).")
lines.append("// Источник: задача_2_Economics of Cities/Econom_Cities_data.csv.")
lines.append("// Каир и Джакарта исключены (известен только Price), как в ЛР 1-3.")
lines.append("// Work — рабочие часы в год; Price — индекс цен (Цюрих = 100); Salary — индекс часовой зарплаты.")
lines.append("")
lines.append("export interface CityRecord {")
lines.append("  name: string")
lines.append("  work: number")
lines.append("  price: number")
lines.append("  salary: number")
lines.append("}")
lines.append("")
lines.append("export const CITIES: CityRecord[] = [")
for city, w, p, s in rows:
    lines.append(f"  {{ name: {city!r}, work: {w}, price: {p}, salary: {s} }},")
lines.append("]")
lines.append("")

out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "data", "cities.ts")
os.makedirs(os.path.dirname(out), exist_ok=True)
with open(out, "w", encoding="utf-8", newline="\n") as f:
    f.write("\n".join(lines))
print(f"written {out}: {len(rows)} cities")
