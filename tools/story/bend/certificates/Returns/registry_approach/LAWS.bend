import Base
import ./Model.bend as Model

law cell_0:
  {Model.cell(9, 20, 32, 26, 12769, 0, False{}) == True{} : Bool}

law cell_1:
  {Model.cell(10, 20, 32, 26, 12769, 0, False{}) == True{} : Bool}

law step_1:
  {Model.adjacent(9, 20, 10, 20) == True{} : Bool}

law cell_2:
  {Model.cell(11, 20, 32, 26, 12769, 0, False{}) == True{} : Bool}

law step_2:
  {Model.adjacent(10, 20, 11, 20) == True{} : Bool}

law cell_3:
  {Model.cell(12, 20, 32, 26, 12769, 0, False{}) == True{} : Bool}

law step_3:
  {Model.adjacent(11, 20, 12, 20) == True{} : Bool}

law cell_4:
  {Model.cell(13, 20, 32, 26, 12770, 0, False{}) == True{} : Bool}

law step_4:
  {Model.adjacent(12, 20, 13, 20) == True{} : Bool}

law cell_5:
  {Model.cell(14, 20, 32, 26, 12289, 0, False{}) == True{} : Bool}

law step_5:
  {Model.adjacent(13, 20, 14, 20) == True{} : Bool}

law cell_6:
  {Model.cell(15, 20, 32, 26, 12289, 0, False{}) == True{} : Bool}

law step_6:
  {Model.adjacent(14, 20, 15, 20) == True{} : Bool}

law cell_7:
  {Model.cell(16, 20, 32, 26, 12289, 0, False{}) == True{} : Bool}

law step_7:
  {Model.adjacent(15, 20, 16, 20) == True{} : Bool}

law cell_8:
  {Model.cell(17, 20, 32, 26, 12289, 0, False{}) == True{} : Bool}

law step_8:
  {Model.adjacent(16, 20, 17, 20) == True{} : Bool}

law cell_9:
  {Model.cell(18, 20, 32, 26, 12289, 0, False{}) == True{} : Bool}

law step_9:
  {Model.adjacent(17, 20, 18, 20) == True{} : Bool}

law cell_10:
  {Model.cell(19, 20, 32, 26, 12289, 0, False{}) == True{} : Bool}

law step_10:
  {Model.adjacent(18, 20, 19, 20) == True{} : Bool}

law cell_11:
  {Model.cell(20, 20, 32, 26, 12289, 0, False{}) == True{} : Bool}

law step_11:
  {Model.adjacent(19, 20, 20, 20) == True{} : Bool}

law cell_12:
  {Model.cell(21, 20, 32, 26, 12289, 0, False{}) == True{} : Bool}

law step_12:
  {Model.adjacent(20, 20, 21, 20) == True{} : Bool}

law cell_13:
  {Model.cell(21, 19, 32, 26, 12289, 0, False{}) == True{} : Bool}

law step_13:
  {Model.adjacent(21, 20, 21, 19) == True{} : Bool}

law cell_14:
  {Model.cell(21, 18, 32, 26, 12289, 0, False{}) == True{} : Bool}

law step_14:
  {Model.adjacent(21, 19, 21, 18) == True{} : Bool}

law cell_15:
  {Model.cell(21, 17, 32, 26, 12289, 0, False{}) == True{} : Bool}

law step_15:
  {Model.adjacent(21, 18, 21, 17) == True{} : Bool}

law cell_16:
  {Model.cell(21, 16, 32, 26, 12289, 0, False{}) == True{} : Bool}

law step_16:
  {Model.adjacent(21, 17, 21, 16) == True{} : Bool}

law cell_17:
  {Model.cell(21, 15, 32, 26, 12289, 0, False{}) == True{} : Bool}

law step_17:
  {Model.adjacent(21, 16, 21, 15) == True{} : Bool}

law cell_18:
  {Model.cell(21, 14, 32, 26, 12289, 0, False{}) == True{} : Bool}

law step_18:
  {Model.adjacent(21, 15, 21, 14) == True{} : Bool}

law cell_19:
  {Model.cell(21, 13, 32, 26, 12289, 0, False{}) == True{} : Bool}

law step_19:
  {Model.adjacent(21, 14, 21, 13) == True{} : Bool}

law cell_20:
  {Model.cell(21, 12, 32, 26, 12289, 0, False{}) == True{} : Bool}

law step_20:
  {Model.adjacent(21, 13, 21, 12) == True{} : Bool}

law cell_21:
  {Model.cell(21, 11, 32, 26, 12289, 0, False{}) == True{} : Bool}

law step_21:
  {Model.adjacent(21, 12, 21, 11) == True{} : Bool}

law cell_22:
  {Model.cell(21, 10, 32, 26, 12801, 0, False{}) == True{} : Bool}

law step_22:
  {Model.adjacent(21, 11, 21, 10) == True{} : Bool}
