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
  {Model.cell(11, 15, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_3:
  {Model.adjacent(11, 16, 11, 15) == True{} : Bool}

law cell_4:
  {Model.cell(11, 14, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_4:
  {Model.adjacent(11, 15, 11, 14) == True{} : Bool}

law cell_5:
  {Model.cell(11, 13, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_5:
  {Model.adjacent(11, 14, 11, 13) == True{} : Bool}

law cell_6:
  {Model.cell(11, 12, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_6:
  {Model.adjacent(11, 13, 11, 12) == True{} : Bool}

law cell_7:
  {Model.cell(12, 12, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_7:
  {Model.adjacent(11, 12, 12, 12) == True{} : Bool}

law cell_8:
  {Model.cell(13, 12, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_8:
  {Model.adjacent(12, 12, 13, 12) == True{} : Bool}

law cell_9:
  {Model.cell(14, 12, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_9:
  {Model.adjacent(13, 12, 14, 12) == True{} : Bool}

law cell_10:
  {Model.cell(15, 12, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_10:
  {Model.adjacent(14, 12, 15, 12) == True{} : Bool}

law cell_11:
  {Model.cell(16, 12, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_11:
  {Model.adjacent(15, 12, 16, 12) == True{} : Bool}

law cell_12:
  {Model.cell(17, 12, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_12:
  {Model.adjacent(16, 12, 17, 12) == True{} : Bool}

law cell_13:
  {Model.cell(18, 12, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_13:
  {Model.adjacent(17, 12, 18, 12) == True{} : Bool}

law cell_14:
  {Model.cell(19, 12, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_14:
  {Model.adjacent(18, 12, 19, 12) == True{} : Bool}

law cell_15:
  {Model.cell(20, 12, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_15:
  {Model.adjacent(19, 12, 20, 12) == True{} : Bool}

law cell_16:
  {Model.cell(21, 12, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_16:
  {Model.adjacent(20, 12, 21, 12) == True{} : Bool}

law cell_17:
  {Model.cell(22, 12, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_17:
  {Model.adjacent(21, 12, 22, 12) == True{} : Bool}

law cell_18:
  {Model.cell(23, 12, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_18:
  {Model.adjacent(22, 12, 23, 12) == True{} : Bool}

law cell_19:
  {Model.cell(24, 12, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_19:
  {Model.adjacent(23, 12, 24, 12) == True{} : Bool}

law cell_20:
  {Model.cell(25, 12, 32, 30, 12752, 0, False{}) == True{} : Bool}

law step_20:
  {Model.adjacent(24, 12, 25, 12) == True{} : Bool}

law cell_21:
  {Model.cell(25, 13, 32, 30, 12760, 0, False{}) == True{} : Bool}

law step_21:
  {Model.adjacent(25, 12, 25, 13) == True{} : Bool}

law cell_22:
  {Model.cell(25, 14, 32, 30, 12760, 0, False{}) == True{} : Bool}

law step_22:
  {Model.adjacent(25, 13, 25, 14) == True{} : Bool}

law cell_23:
  {Model.cell(25, 15, 32, 30, 12768, 0, False{}) == True{} : Bool}

law step_23:
  {Model.adjacent(25, 14, 25, 15) == True{} : Bool}

law cell_24:
  {Model.cell(25, 16, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_24:
  {Model.adjacent(25, 15, 25, 16) == True{} : Bool}

law cell_25:
  {Model.cell(25, 17, 32, 30, 12292, 0, False{}) == True{} : Bool}

law step_25:
  {Model.adjacent(25, 16, 25, 17) == True{} : Bool}

law cell_26:
  {Model.cell(25, 18, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_26:
  {Model.adjacent(25, 17, 25, 18) == True{} : Bool}

law cell_27:
  {Model.cell(26, 18, 32, 30, 12289, 0, False{}) == True{} : Bool}

law step_27:
  {Model.adjacent(25, 18, 26, 18) == True{} : Bool}
