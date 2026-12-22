import Base
import ./Model.bend as Model

law cell_0:
  {Model.cell(9, 20, 40, 28, 12753, 0, False{}) == True{} : Bool}

law cell_1:
  {Model.cell(10, 20, 40, 28, 12753, 0, False{}) == True{} : Bool}

law step_1:
  {Model.adjacent(9, 20, 10, 20) == True{} : Bool}

law cell_2:
  {Model.cell(11, 20, 40, 28, 12753, 0, False{}) == True{} : Bool}

law step_2:
  {Model.adjacent(10, 20, 11, 20) == True{} : Bool}

law cell_3:
  {Model.cell(12, 20, 40, 28, 12754, 0, False{}) == True{} : Bool}

law step_3:
  {Model.adjacent(11, 20, 12, 20) == True{} : Bool}

law cell_4:
  {Model.cell(13, 20, 40, 28, 12289, 0, False{}) == True{} : Bool}

law step_4:
  {Model.adjacent(12, 20, 13, 20) == True{} : Bool}

law cell_5:
  {Model.cell(13, 21, 40, 28, 12289, 0, False{}) == True{} : Bool}

law step_5:
  {Model.adjacent(13, 20, 13, 21) == True{} : Bool}

law cell_6:
  {Model.cell(13, 22, 40, 28, 12289, 0, False{}) == True{} : Bool}

law step_6:
  {Model.adjacent(13, 21, 13, 22) == True{} : Bool}

law cell_7:
  {Model.cell(13, 23, 40, 28, 12289, 0, False{}) == True{} : Bool}

law step_7:
  {Model.adjacent(13, 22, 13, 23) == True{} : Bool}

law cell_8:
  {Model.cell(14, 23, 40, 28, 12289, 0, False{}) == True{} : Bool}

law step_8:
  {Model.adjacent(13, 23, 14, 23) == True{} : Bool}

law cell_9:
  {Model.cell(15, 23, 40, 28, 12289, 0, False{}) == True{} : Bool}

law step_9:
  {Model.adjacent(14, 23, 15, 23) == True{} : Bool}

law cell_10:
  {Model.cell(16, 23, 40, 28, 12289, 0, False{}) == True{} : Bool}

law step_10:
  {Model.adjacent(15, 23, 16, 23) == True{} : Bool}

law cell_11:
  {Model.cell(17, 23, 40, 28, 12289, 0, False{}) == True{} : Bool}

law step_11:
  {Model.adjacent(16, 23, 17, 23) == True{} : Bool}

law cell_12:
  {Model.cell(18, 23, 40, 28, 12289, 0, False{}) == True{} : Bool}

law step_12:
  {Model.adjacent(17, 23, 18, 23) == True{} : Bool}

law cell_13:
  {Model.cell(19, 23, 40, 28, 12289, 0, False{}) == True{} : Bool}

law step_13:
  {Model.adjacent(18, 23, 19, 23) == True{} : Bool}

law cell_14:
  {Model.cell(20, 23, 40, 28, 12289, 0, False{}) == True{} : Bool}

law step_14:
  {Model.adjacent(19, 23, 20, 23) == True{} : Bool}

law cell_15:
  {Model.cell(21, 23, 40, 28, 12289, 0, False{}) == True{} : Bool}

law step_15:
  {Model.adjacent(20, 23, 21, 23) == True{} : Bool}

law cell_16:
  {Model.cell(22, 23, 40, 28, 12289, 0, False{}) == True{} : Bool}

law step_16:
  {Model.adjacent(21, 23, 22, 23) == True{} : Bool}

law cell_17:
  {Model.cell(23, 23, 40, 28, 12289, 0, False{}) == True{} : Bool}

law step_17:
  {Model.adjacent(22, 23, 23, 23) == True{} : Bool}

law cell_18:
  {Model.cell(24, 23, 40, 28, 12289, 0, False{}) == True{} : Bool}

law step_18:
  {Model.adjacent(23, 23, 24, 23) == True{} : Bool}

law cell_19:
  {Model.cell(25, 23, 40, 28, 12289, 0, False{}) == True{} : Bool}

law step_19:
  {Model.adjacent(24, 23, 25, 23) == True{} : Bool}

law cell_20:
  {Model.cell(26, 23, 40, 28, 12289, 0, False{}) == True{} : Bool}

law step_20:
  {Model.adjacent(25, 23, 26, 23) == True{} : Bool}

law cell_21:
  {Model.cell(27, 23, 40, 28, 12289, 0, False{}) == True{} : Bool}

law step_21:
  {Model.adjacent(26, 23, 27, 23) == True{} : Bool}

law cell_22:
  {Model.cell(28, 23, 40, 28, 12289, 0, False{}) == True{} : Bool}

law step_22:
  {Model.adjacent(27, 23, 28, 23) == True{} : Bool}

law cell_23:
  {Model.cell(29, 23, 40, 28, 12801, 0, False{}) == True{} : Bool}

law step_23:
  {Model.adjacent(28, 23, 29, 23) == True{} : Bool}
