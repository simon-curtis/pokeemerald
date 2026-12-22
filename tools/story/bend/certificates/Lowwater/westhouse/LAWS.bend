import Base
import ./Model.bend as Model

law cell_0:
  {Model.cell(18, 27, 40, 36, 12568, 0, False{}) == True{} : Bool}

law cell_1:
  {Model.cell(17, 27, 40, 36, 12289, 0, False{}) == True{} : Bool}

law step_1:
  {Model.adjacent(18, 27, 17, 27) == True{} : Bool}

law cell_2:
  {Model.cell(17, 26, 40, 36, 12289, 0, False{}) == True{} : Bool}

law step_2:
  {Model.adjacent(17, 27, 17, 26) == True{} : Bool}

law cell_3:
  {Model.cell(17, 25, 40, 36, 12289, 0, False{}) == True{} : Bool}

law step_3:
  {Model.adjacent(17, 26, 17, 25) == True{} : Bool}

law cell_4:
  {Model.cell(17, 24, 40, 36, 12289, 0, False{}) == True{} : Bool}

law step_4:
  {Model.adjacent(17, 25, 17, 24) == True{} : Bool}

law cell_5:
  {Model.cell(17, 23, 40, 36, 12289, 0, False{}) == True{} : Bool}

law step_5:
  {Model.adjacent(17, 24, 17, 23) == True{} : Bool}

law cell_6:
  {Model.cell(17, 22, 40, 36, 12289, 0, False{}) == True{} : Bool}

law step_6:
  {Model.adjacent(17, 23, 17, 22) == True{} : Bool}

law cell_7:
  {Model.cell(16, 22, 40, 36, 12814, 0, False{}) == True{} : Bool}

law step_7:
  {Model.adjacent(17, 22, 16, 22) == True{} : Bool}

law cell_8:
  {Model.cell(15, 22, 40, 36, 12813, 0, False{}) == True{} : Bool}

law step_8:
  {Model.adjacent(16, 22, 15, 22) == True{} : Bool}

law cell_9:
  {Model.cell(14, 22, 40, 36, 12813, 0, False{}) == True{} : Bool}

law step_9:
  {Model.adjacent(15, 22, 14, 22) == True{} : Bool}

law cell_10:
  {Model.cell(13, 22, 40, 36, 12813, 0, False{}) == True{} : Bool}

law step_10:
  {Model.adjacent(14, 22, 13, 22) == True{} : Bool}

law cell_11:
  {Model.cell(12, 22, 40, 36, 12867, 0, False{}) == True{} : Bool}

law step_11:
  {Model.adjacent(13, 22, 12, 22) == True{} : Bool}

law cell_12:
  {Model.cell(11, 22, 40, 36, 12866, 0, False{}) == True{} : Bool}

law step_12:
  {Model.adjacent(12, 22, 11, 22) == True{} : Bool}

law cell_13:
  {Model.cell(10, 22, 40, 36, 12812, 0, False{}) == True{} : Bool}

law step_13:
  {Model.adjacent(11, 22, 10, 22) == True{} : Bool}

law cell_14:
  {Model.cell(9, 22, 40, 36, 12289, 0, False{}) == True{} : Bool}

law step_14:
  {Model.adjacent(10, 22, 9, 22) == True{} : Bool}

law cell_15:
  {Model.cell(9, 21, 40, 36, 12289, 0, False{}) == True{} : Bool}

law step_15:
  {Model.adjacent(9, 22, 9, 21) == True{} : Bool}

law cell_16:
  {Model.cell(9, 20, 40, 36, 12289, 0, False{}) == True{} : Bool}

law step_16:
  {Model.adjacent(9, 21, 9, 20) == True{} : Bool}

law cell_17:
  {Model.cell(9, 19, 40, 36, 12289, 0, False{}) == True{} : Bool}

law step_17:
  {Model.adjacent(9, 20, 9, 19) == True{} : Bool}

law cell_18:
  {Model.cell(9, 18, 40, 36, 12292, 0, False{}) == True{} : Bool}

law step_18:
  {Model.adjacent(9, 19, 9, 18) == True{} : Bool}

law cell_19:
  {Model.cell(9, 17, 40, 36, 12289, 0, False{}) == True{} : Bool}

law step_19:
  {Model.adjacent(9, 18, 9, 17) == True{} : Bool}

law cell_20:
  {Model.cell(9, 16, 40, 36, 12289, 0, False{}) == True{} : Bool}

law step_20:
  {Model.adjacent(9, 17, 9, 16) == True{} : Bool}

law cell_21:
  {Model.cell(9, 15, 40, 36, 12289, 0, False{}) == True{} : Bool}

law step_21:
  {Model.adjacent(9, 16, 9, 15) == True{} : Bool}

law cell_22:
  {Model.cell(9, 14, 40, 36, 12289, 0, False{}) == True{} : Bool}

law step_22:
  {Model.adjacent(9, 15, 9, 14) == True{} : Bool}

law cell_23:
  {Model.cell(8, 14, 40, 36, 12810, 0, False{}) == True{} : Bool}

law step_23:
  {Model.adjacent(9, 14, 8, 14) == True{} : Bool}

law cell_24:
  {Model.cell(7, 14, 40, 36, 12809, 0, False{}) == True{} : Bool}

law step_24:
  {Model.adjacent(8, 14, 7, 14) == True{} : Bool}

law cell_25:
  {Model.cell(7, 13, 40, 36, 12289, 0, False{}) == True{} : Bool}

law step_25:
  {Model.adjacent(7, 14, 7, 13) == True{} : Bool}

law cell_26:
  {Model.cell(7, 12, 40, 36, 12289, 0, False{}) == True{} : Bool}

law step_26:
  {Model.adjacent(7, 13, 7, 12) == True{} : Bool}

law cell_27:
  {Model.cell(7, 11, 40, 36, 12801, 0, False{}) == True{} : Bool}

law step_27:
  {Model.adjacent(7, 12, 7, 11) == True{} : Bool}
