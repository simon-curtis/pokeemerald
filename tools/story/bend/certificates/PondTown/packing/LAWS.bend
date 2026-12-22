import Base
import ./Model.bend as Model

law cell_0:
  {Model.cell(9, 16, 32, 30, 12761, 0, False{}) == True{} : Bool}

law cell_1:
  {Model.cell(10, 16, 32, 30, 12762, 0, False{}) == True{} : Bool}

law step_1:
  {Model.adjacent(9, 16, 10, 16) == True{} : Bool}

law cell_2:
  {Model.cell(11, 16, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_2:
  {Model.adjacent(10, 16, 11, 16) == True{} : Bool}

law cell_3:
  {Model.cell(11, 17, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_3:
  {Model.adjacent(11, 16, 11, 17) == True{} : Bool}

law cell_4:
  {Model.cell(11, 18, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_4:
  {Model.adjacent(11, 17, 11, 18) == True{} : Bool}

law cell_5:
  {Model.cell(11, 19, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_5:
  {Model.adjacent(11, 18, 11, 19) == True{} : Bool}

law cell_6:
  {Model.cell(11, 20, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_6:
  {Model.adjacent(11, 19, 11, 20) == True{} : Bool}

law cell_7:
  {Model.cell(11, 21, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_7:
  {Model.adjacent(11, 20, 11, 21) == True{} : Bool}

law cell_8:
  {Model.cell(11, 22, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_8:
  {Model.adjacent(11, 21, 11, 22) == True{} : Bool}

law cell_9:
  {Model.cell(11, 23, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_9:
  {Model.adjacent(11, 22, 11, 23) == True{} : Bool}

law cell_10:
  {Model.cell(11, 24, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_10:
  {Model.adjacent(11, 23, 11, 24) == True{} : Bool}

law cell_11:
  {Model.cell(12, 24, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_11:
  {Model.adjacent(11, 24, 12, 24) == True{} : Bool}

law cell_12:
  {Model.cell(13, 24, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_12:
  {Model.adjacent(12, 24, 13, 24) == True{} : Bool}

law cell_13:
  {Model.cell(14, 24, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_13:
  {Model.adjacent(13, 24, 14, 24) == True{} : Bool}

law cell_14:
  {Model.cell(14, 25, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_14:
  {Model.adjacent(14, 24, 14, 25) == True{} : Bool}

law cell_15:
  {Model.cell(14, 26, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_15:
  {Model.adjacent(14, 25, 14, 26) == True{} : Bool}

law cell_16:
  {Model.cell(15, 26, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_16:
  {Model.adjacent(14, 26, 15, 26) == True{} : Bool}

law cell_17:
  {Model.cell(16, 26, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_17:
  {Model.adjacent(15, 26, 16, 26) == True{} : Bool}

law cell_18:
  {Model.cell(17, 26, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_18:
  {Model.adjacent(16, 26, 17, 26) == True{} : Bool}

law cell_19:
  {Model.cell(18, 26, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_19:
  {Model.adjacent(17, 26, 18, 26) == True{} : Bool}

law cell_20:
  {Model.cell(19, 26, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_20:
  {Model.adjacent(18, 26, 19, 26) == True{} : Bool}

law cell_21:
  {Model.cell(20, 26, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_21:
  {Model.adjacent(19, 26, 20, 26) == True{} : Bool}

law cell_22:
  {Model.cell(21, 26, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_22:
  {Model.adjacent(20, 26, 21, 26) == True{} : Bool}

law cell_23:
  {Model.cell(22, 26, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_23:
  {Model.adjacent(21, 26, 22, 26) == True{} : Bool}

law cell_24:
  {Model.cell(23, 26, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_24:
  {Model.adjacent(22, 26, 23, 26) == True{} : Bool}

law cell_25:
  {Model.cell(24, 26, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_25:
  {Model.adjacent(23, 26, 24, 26) == True{} : Bool}

law cell_26:
  {Model.cell(24, 25, 32, 30, 12801, 0, False{}) == True{} : Bool}

law step_26:
  {Model.adjacent(24, 26, 24, 25) == True{} : Bool}
