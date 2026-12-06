# ANALYTICS_PLAN

## 1. Вопросы к данным

1. Сколько посетителей начали игру? (`game_start`)
2. Сколько попыток доходит до фазы 2 и до фазы 3? (`phase_2_reached`, `phase_3_reached`)
3. На какой фазе чаще заканчивается попытка? (`game_over`, параметр `phase`)
4. Собирают ли игроки алмазы и используют ли пружины, и в какой фазе? (`diamond_collected`, `spring_used`, `game_over` с `diamonds` и `springs`)
5. Начинают ли игроки новую попытку после поражения? (`restart`, `game_start` с `attempt` ≥ 2)


## 2. Карта событий

| Событие | Когда отправляется | Зачем |
|---|---|---|
| `game_start` | Началась попытка | Вопросы 1, 5 |
| `phase_2_reached` | Один раз за попытку, при 20-й платформе | Вопрос 2 |
| `phase_3_reached` | Один раз за попытку, при 60-й платформе | Вопрос 2 |
| `life_lost` | Потеряна жизнь (падение или враг) | Где и от чего теряют жизни |
| `diamond_collected` | Игрок подобрал алмаз | Вопрос 4 |
| `spring_used` | Игрок отскочил от пружины | Вопрос 4 |
| `game_over` | Попытка завершена (жизни закончились) | Вопросы 3, 5 |
| `restart` | Игрок нажал «Играть снова» на экране конца игры (кнопка, Enter или Space) | Вопрос 5 |


## 3. Параметры событий

| Событие | Параметры |
|---|---|
| `game_start` | `run_id`, `attempt`, `platform` (`mobile` / `desktop`) |
| `phase_2_reached`, `phase_3_reached` | `run_id`, `score`, `platforms`, `elapsed_sec`, `lives_left` |
| `life_lost` | `run_id`, `reason` (`fall` / `enemy`), `life_number`, `lives_left`, `phase`, `platforms`, `last_platform_type` |
| `diamond_collected`, `spring_used` | `run_id`, `phase`, `score`, `platforms` |
| `game_over` | `run_id`, `score`, `phase`, `duration_sec`, `outcome` (`defeat`), `reason`, `platforms`, `diamonds`, `springs` |
| `restart` | `run_id` завершённой попытки, `attempt`, `phase`, `score` |

Персональные данные и покадровые координаты не собираются. Вебвизор отключён.

## 4. Ожидаемый порядок событий

Обычная попытка:

```
game_start → life_lost → life_lost → life_lost → game_over → restart → game_start
```

Попытка, после которой игрок вернулся в меню:

```
game_start → ... → game_over → (меню) → game_start
```

Попытка, дошедшая до поздней фазы:

```
game_start → diamond_collected → phase_2_reached → (spring_used) → phase_3_reached → life_lost ×3 → game_over → restart → game_start
```

## 5. Результаты проверки


## 6. Учебный тест и свободная игра

