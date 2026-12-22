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
  {Model.cell(13, 19, 40, 28, 12289, 0, False{}) == True{} : Bool}

law step_5:
  {Model.adjacent(13, 20, 13, 19) == True{} : Bool}

law cell_6:
  {Model.cell(13, 18, 40, 28, 12289, 0, False{}) == True{} : Bool}

law step_6:
  {Model.adjacent(13, 19, 13, 18) == True{} : Bool}

law cell_7:
  {Model.cell(13, 17, 40, 28, 12289, 0, False{}) == True{} : Bool}

law step_7:
  {Model.adjacent(13, 18, 13, 17) == True{} : Bool}

law cell_8:
  {Model.cell(13, 16, 40, 28, 12289, 0, False{}) == True{} : Bool}

law step_8:
  {Model.adjacent(13, 17, 13, 16) == True{} : Bool}

law cell_9:
  {Model.cell(13, 15, 40, 28, 12289, 0, False{}) == True{} : Bool}

law step_9:
  {Model.adjacent(13, 16, 13, 15) == True{} : Bool}

law cell_10:
  {Model.cell(13, 14, 40, 28, 12289, 0, False{}) == True{} : Bool}

law step_10:
  {Model.adjacent(13, 15, 13, 14) == True{} : Bool}

law cell_11:
  {Model.cell(13, 13, 40, 28, 12289, 0, False{}) == True{} : Bool}

law step_11:
  {Model.adjacent(13, 14, 13, 13) == True{} : Bool}

law cell_12:
  {Model.cell(13, 12, 40, 28, 12289, 0, False{}) == True{} : Bool}

law step_12:
  {Model.adjacent(13, 13, 13, 12) == True{} : Bool}

law cell_13:
  {Model.cell(13, 11, 40, 28, 12289, 0, False{}) == True{} : Bool}

law step_13:
  {Model.adjacent(13, 12, 13, 11) == True{} : Bool}

law cell_14:
  {Model.cell(13, 10, 40, 28, 12289, 0, False{}) == True{} : Bool}

law step_14:
  {Model.adjacent(13, 11, 13, 10) == True{} : Bool}

law cell_15:
  {Model.cell(14, 10, 40, 28, 12289, 0, False{}) == True{} : Bool}

law step_15:
  {Model.adjacent(13, 10, 14, 10) == True{} : Bool}

law cell_16:
  {Model.cell(15, 10, 40, 28, 12289, 0, False{}) == True{} : Bool}

law step_16:
  {Model.adjacent(14, 10, 15, 10) == True{} : Bool}

law cell_17:
  {Model.cell(16, 10, 40, 28, 12289, 0, False{}) == True{} : Bool}

law step_17:
  {Model.adjacent(15, 10, 16, 10) == True{} : Bool}

law cell_18:
  {Model.cell(17, 10, 40, 28, 12289, 0, False{}) == True{} : Bool}

law step_18:
  {Model.adjacent(16, 10, 17, 10) == True{} : Bool}

law cell_19:
  {Model.cell(18, 10, 40, 28, 12289, 0, False{}) == True{} : Bool}

law step_19:
  {Model.adjacent(17, 10, 18, 10) == True{} : Bool}

law cell_20:
  {Model.cell(19, 10, 40, 28, 12289, 0, False{}) == True{} : Bool}

law step_20:
  {Model.adjacent(18, 10, 19, 10) == True{} : Bool}

law cell_21:
  {Model.cell(20, 10, 40, 28, 12289, 0, False{}) == True{} : Bool}

law step_21:
  {Model.adjacent(19, 10, 20, 10) == True{} : Bool}

law cell_22:
  {Model.cell(21, 10, 40, 28, 12289, 0, False{}) == True{} : Bool}

law step_22:
  {Model.adjacent(20, 10, 21, 10) == True{} : Bool}

law cell_23:
  {Model.cell(22, 10, 40, 28, 12289, 0, False{}) == True{} : Bool}

law step_23:
  {Model.adjacent(21, 10, 22, 10) == True{} : Bool}

law cell_24:
  {Model.cell(23, 10, 40, 28, 12289, 0, False{}) == True{} : Bool}

law step_24:
  {Model.adjacent(22, 10, 23, 10) == True{} : Bool}

law cell_25:
  {Model.cell(24, 10, 40, 28, 12289, 0, False{}) == True{} : Bool}

law step_25:
  {Model.adjacent(23, 10, 24, 10) == True{} : Bool}

law cell_26:
  {Model.cell(25, 10, 40, 28, 12289, 0, False{}) == True{} : Bool}

law step_26:
  {Model.adjacent(24, 10, 25, 10) == True{} : Bool}

law cell_27:
  {Model.cell(26, 10, 40, 28, 12289, 0, False{}) == True{} : Bool}

law step_27:
  {Model.adjacent(25, 10, 26, 10) == True{} : Bool}

law cell_28:
  {Model.cell(27, 10, 40, 28, 12289, 0, False{}) == True{} : Bool}

law step_28:
  {Model.adjacent(26, 10, 27, 10) == True{} : Bool}

law cell_29:
  {Model.cell(28, 10, 40, 28, 12289, 0, False{}) == True{} : Bool}

law step_29:
  {Model.adjacent(27, 10, 28, 10) == True{} : Bool}

law cell_30:
  {Model.cell(28, 11, 40, 28, 12289, 0, False{}) == True{} : Bool}

law step_30:
  {Model.adjacent(28, 10, 28, 11) == True{} : Bool}

law cell_31:
  {Model.cell(29, 11, 40, 28, 12289, 0, False{}) == True{} : Bool}

law step_31:
  {Model.adjacent(28, 11, 29, 11) == True{} : Bool}
